from __future__ import annotations

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import ApiError
from app.core.logging import bind_context
from app.core.rate_limit import limiter
from app.core.security import (
    authenticate_user,
    create_token,
    current_user,
    current_user_from_refresh,
    decode_token,
    hash_password_pbkdf2_sha256,
)
from app.db.models import Organisation, Utilisateur
from app.db.session import get_db
from app.modules.resources import serialize_model
from app.schemas.auth import (
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_refresh_cookie(response: Response, user: Utilisateur) -> None:
    settings = get_settings()
    refresh_token = create_token(
        str(user.utilisateur_id),
        "refresh",
        timedelta(days=settings.refresh_token_days),
        {"role": user.role},
    )
    response.set_cookie(
        "refresh_token",
        refresh_token,
        httponly=True,
        secure=settings.environment == "production",
        samesite="strict",
        max_age=settings.refresh_token_days * 24 * 60 * 60,
    )


def _token_response(user: Utilisateur, *, include_user: bool = False) -> dict:
    settings = get_settings()
    token = create_token(
        str(user.utilisateur_id),
        "access",
        timedelta(minutes=settings.access_token_minutes),
        {"role": user.role},
    )
    data = {"access_token": token, "token_type": "bearer"}
    if include_user:
        data["user"] = serialize_model(user)
    return {"data": data}


@router.post("/login")
@limiter.limit("10/minute")
def login(
    request: Request,
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    user = authenticate_user(db, payload.identifiant, payload.mot_de_passe)
    if not user:
        raise ApiError(401, "unauthorized", "Identifiants invalides.")
    _set_refresh_cookie(response, user)
    return _token_response(user)


@router.post("/register", status_code=201)
@limiter.limit("10/minute")
def register(
    request: Request,
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> dict:
    if len(payload.mot_de_passe) < 6:
        raise ApiError(422, "validation_error", "Le mot de passe doit contenir au moins 6 caractères.")

    existing_user = db.execute(
        select(Utilisateur).where(
            or_(
                Utilisateur.nom_utilisateur == payload.nom_utilisateur,
                Utilisateur.email == payload.email,
            )
        )
    ).scalar_one_or_none()
    if existing_user:
        raise ApiError(409, "conflict", "Cet identifiant ou cet email est déjà utilisé.")

    organisation_id = payload.organisation_id
    if organisation_id is not None:
        if db.get(Organisation, organisation_id) is None:
            raise ApiError(422, "validation_error", "Organisation introuvable.")
    elif db.get(Organisation, 1) is not None:
        organisation_id = 1

    now = datetime.utcnow()
    user = Utilisateur(
        organisation_id=organisation_id,
        nom_utilisateur=payload.nom_utilisateur,
        prenom=payload.prenom or None,
        nom=payload.nom or None,
        email=payload.email,
        date_naissance=payload.date_naissance,
        genre=payload.genre or "Inconnu",
        taille_cm=payload.taille_cm,
        role="UTILISATEUR",
        statut="ACTIF",
        mot_de_passe_hash=hash_password_pbkdf2_sha256(payload.mot_de_passe),
        cree_le=now,
        modifie_le=now,
    )
    try:
        db.add(user)
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "conflict", "Cet identifiant ou cet email est déjà utilisé.")

    _set_refresh_cookie(response, user)
    return _token_response(user, include_user=True)


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie("refresh_token")
    return {"data": {"message": "Deconnexion effectuee."}}


@router.post("/refresh")
def refresh(user: Utilisateur = Depends(current_user_from_refresh)) -> dict:
    return _token_response(user)


@router.get("/me")
def me(user: Utilisateur = Depends(current_user)) -> dict:
    return {"data": serialize_model(user)}


@router.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password(
    request: Request,
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> dict:
    """Génère un token de reset court et le journalise.

    Réponse anti-énumération : succès systématique. En non-production, le token
    est inclus dans la réponse pour permettre le test ; en production, il faut
    le router via email (TODO Sprint 6).
    """
    settings = get_settings()
    user = db.execute(select(Utilisateur).where(Utilisateur.email == payload.email)).scalar_one_or_none()
    log = bind_context(request_id=getattr(request.state, "request_id", "-"))

    if not user or user.statut != "ACTIF":
        log.info("forgot-password requested for unknown/inactive email={}", payload.email)
        return {"data": {"message": "Si le compte existe, un lien a ete envoye."}}

    reset_token = create_token(
        str(user.utilisateur_id),
        "reset",
        timedelta(minutes=settings.password_reset_token_minutes),
    )
    log.info("forgot-password token issued user_id={}", user.utilisateur_id)

    payload_response: dict = {"message": "Si le compte existe, un lien a ete envoye."}
    if settings.environment != "production":
        payload_response["reset_token"] = reset_token
        payload_response["expires_in_minutes"] = settings.password_reset_token_minutes
    return {"data": payload_response}


@router.post("/reset-password")
@limiter.limit("10/minute")
def reset_password(
    request: Request,
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> dict:
    decoded = decode_token(payload.reset_token, "reset")
    user = db.get(Utilisateur, int(decoded["sub"]))
    if not user or user.statut != "ACTIF":
        raise ApiError(401, "unauthorized", "Token invalide.")
    user.mot_de_passe_hash = hash_password_pbkdf2_sha256(payload.nouveau_mot_de_passe)
    db.commit()

    log = bind_context(request_id=getattr(request.state, "request_id", "-"))
    log.info("password reset success user_id={}", user.utilisateur_id)
    return {"data": {"message": "Mot de passe mis a jour."}}
