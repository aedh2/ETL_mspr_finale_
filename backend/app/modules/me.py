from __future__ import annotations

from datetime import date, datetime
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.core.pagination import (
    PaginationParams,
    apply_search,
    apply_sort,
    filters_echo,
    paginated_response,
    pagination_params,
)
from app.core.security import (
    current_user,
    hash_password_pbkdf2_sha256,
    verify_password,
)
from app.db.models import (
    JournalAlimentaire,
    MesureBiometrique,
    MesureSommeilSante,
    ObjectifUtilisateur,
    Plat,
    ProgressionPhoto,
    SeanceEntrainement,
    Utilisateur,
)
from app.db.session import get_db
from app.modules.resources import serialize_model
from app.schemas.auth import ChangePasswordRequest, UpdateProfileRequest
from app.schemas.me import ChartParams, chart_params, chart_params_no_metric
from app.services import me_metrics, me_nutrition, me_sport

router = APIRouter(prefix="/me", tags=["me"])


# Whitelists de tri/recherche par ressource owned (clef = nom de ressource).
ME_SORT_DEFAULTS: dict[type, dict[str, Any]] = {
    ObjectifUtilisateur: {
        "default": "objectif_id",
        "sortable": ("objectif_id", "date_debut", "date_fin", "type_objectif"),
        "searchable": ("type_objectif", "commentaire"),
    },
    ProgressionPhoto: {
        "default": "photo_id",
        "sortable": ("photo_id", "prise_le", "type_photo"),
        "searchable": ("type_photo",),
    },
    MesureBiometrique: {
        "default": "mesure_id",
        "sortable": ("mesure_id", "mesure_le", "poids_kg", "imc"),
        "searchable": (),
    },
    MesureSommeilSante: {
        "default": "mesure_sommeil_id",
        "sortable": ("mesure_sommeil_id", "mesure_le", "duree_sommeil_h", "qualite_sommeil_score"),
        "searchable": ("trouble_sommeil_normalise",),
    },
    SeanceEntrainement: {
        "default": "seance_id",
        "sortable": ("seance_id", "date_seance", "duree_seance_min", "calories_brulees_total"),
        "searchable": ("type_entrainement",),
    },
    Plat: {
        "default": "plat_id",
        "sortable": ("plat_id", "consomme_le", "calories_totales_kcal", "type_repas"),
        "searchable": ("nom_plat", "type_repas"),
    },
    JournalAlimentaire: {
        "default": "journal_id",
        "sortable": ("journal_id", "consomme_le", "calories_kcal", "type_repas"),
        "searchable": ("aliment_nom_libre", "type_repas"),
    },
}


def _list_owned(model: type, db: Session, user: Utilisateur, pagination: PaginationParams) -> dict[str, Any]:
    meta = ME_SORT_DEFAULTS.get(model, {})
    default_field = meta.get("default") or list(model.__table__.primary_key.columns)[0].name
    sortable = meta.get("sortable") or (default_field,)
    searchable = meta.get("searchable") or ()

    stmt = select(model).where(model.utilisateur_id == user.utilisateur_id)
    stmt = apply_search(stmt, model, pagination, searchable=searchable)
    stmt = apply_sort(stmt, model, pagination, sortable=sortable, default_field=default_field)
    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.execute(stmt.offset(pagination.offset).limit(pagination.page_size)).scalars().all()
    return paginated_response(
        [serialize_model(row) for row in rows],
        pagination.page,
        pagination.page_size,
        int(total),
        filters=filters_echo(pagination),
    )


@router.get("/profile")
def get_profile(user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    return {"data": serialize_model(user)}


@router.put("/profile")
def update_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True)
    if "date_naissance" in data and data["date_naissance"] is not None:
        try:
            data["date_naissance"] = date.fromisoformat(data["date_naissance"])
        except ValueError:
            raise ApiError(422, "validation_error", "date_naissance doit etre au format YYYY-MM-DD.")
    for field, value in data.items():
        setattr(user, field, value)
    user.modifie_le = datetime.utcnow()
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ApiError(409, "conflict", "Conflit d'unicite (nom_utilisateur deja pris).")
    db.refresh(user)
    return {"data": serialize_model(user)}


@router.put("/password")
def update_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    if not verify_password(payload.ancien_mot_de_passe, user.mot_de_passe_hash):
        raise ApiError(401, "unauthorized", "Ancien mot de passe incorrect.")
    if payload.ancien_mot_de_passe == payload.nouveau_mot_de_passe:
        raise ApiError(422, "validation_error", "Le nouveau mot de passe doit differer de l'ancien.")
    user.mot_de_passe_hash = hash_password_pbkdf2_sha256(payload.nouveau_mot_de_passe)
    user.modifie_le = datetime.utcnow()
    db.commit()
    return {"data": {"message": "Mot de passe mis a jour."}}


@router.get("/kpis")
def kpis(db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    return {"data": me_metrics.user_kpis(db, user.utilisateur_id)}


@router.get("/objectifs/actif")
def objectif_actif(db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    obj = me_metrics.objectif_actif(db, user.utilisateur_id)
    if obj is None:
        raise ApiError(404, "not_found", "Aucun objectif actif.")
    return {"data": obj}


@router.get("/mesures-biometriques/latest")
def biometrie_latest(db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    row = me_metrics.latest_biometrie(db, user.utilisateur_id)
    if row is None:
        raise ApiError(404, "not_found", "Aucune mesure biometrique.")
    return {"data": row}


@router.get("/mesures-biometriques/charts")
def biometrie_charts(
    params: ChartParams = Depends(chart_params),
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_metrics.biometrie_chart(db, user.utilisateur_id, params)}


@router.get("/sommeil-sante/latest")
def sommeil_latest(db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    row = me_metrics.latest_sommeil(db, user.utilisateur_id)
    if row is None:
        raise ApiError(404, "not_found", "Aucune mesure de sommeil.")
    return {"data": row}


@router.get("/sommeil-sante/charts")
def sommeil_charts(
    params: ChartParams = Depends(chart_params),
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_metrics.sommeil_chart(db, user.utilisateur_id, params)}


# ----- sport / séances : ordre important (statiques avant {seance_id}) -----


@router.get("/seances/kpis")
def seances_kpis(db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)) -> dict[str, Any]:
    return {"data": me_sport.seances_kpis(db, user.utilisateur_id)}


@router.get("/seances/charts")
def seances_charts(
    params: ChartParams = Depends(chart_params_no_metric),
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_sport.seances_chart(db, user.utilisateur_id, params)}


@router.get("/seances/{seance_id}/exercices")
def seance_exercices(
    seance_id: int,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_sport.list_seance_exercices(db, user.utilisateur_id, seance_id)}


@router.get("/seances/{seance_id}")
def seance_detail(
    seance_id: int,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_sport.get_seance(db, user.utilisateur_id, seance_id)}


# ----- nutrition : plat détail + charts -----


@router.get("/nutrition/charts")
def nutrition_charts(
    params: ChartParams = Depends(chart_params_no_metric),
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_nutrition.nutrition_charts(db, user.utilisateur_id, params)}


@router.get("/plats/{plat_id}/lignes")
def plat_lignes(
    plat_id: int,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_nutrition.list_plat_lignes(db, user.utilisateur_id, plat_id)}


@router.get("/plats/{plat_id}")
def plat_detail(
    plat_id: int,
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(current_user),
) -> dict[str, Any]:
    return {"data": me_nutrition.get_plat(db, user.utilisateur_id, plat_id)}


@router.get("/objectifs")
def objectifs(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(ObjectifUtilisateur, db, user, pagination)


@router.get("/photos")
def photos(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(ProgressionPhoto, db, user, pagination)


@router.get("/mesures-biometriques")
def mesures_biometriques(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(MesureBiometrique, db, user, pagination)


@router.get("/sommeil-sante")
def sommeil_sante(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(MesureSommeilSante, db, user, pagination)


@router.get("/seances")
def seances(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(SeanceEntrainement, db, user, pagination)


@router.get("/plats")
def plats(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(Plat, db, user, pagination)


@router.get("/journal-alimentaire")
def journal_alimentaire(pagination: PaginationParams = Depends(pagination_params), db: Session = Depends(get_db), user: Utilisateur = Depends(current_user)):
    return _list_owned(JournalAlimentaire, db, user, pagination)
