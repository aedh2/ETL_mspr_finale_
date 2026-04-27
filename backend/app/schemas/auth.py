from __future__ import annotations

from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    identifiant: str = Field(min_length=1)
    mot_de_passe: str = Field(min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LogoutResponse(BaseModel):
    message: str


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=3, max_length=255, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ResetPasswordRequest(BaseModel):
    reset_token: str = Field(min_length=10)
    nouveau_mot_de_passe: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    ancien_mot_de_passe: str = Field(min_length=1)
    nouveau_mot_de_passe: str = Field(min_length=8, max_length=128)


class UpdateProfileRequest(BaseModel):
    """Champs autorisés pour l'auto-modification du profil utilisateur.

    Volontairement restrictif : pas de role/statut/organisation_id/email modifiables ici.
    """

    model_config = ConfigDict(extra="forbid")

    nom: str | None = Field(default=None, max_length=120)
    prenom: str | None = Field(default=None, max_length=120)
    nom_utilisateur: str | None = Field(default=None, max_length=80)
    taille_cm: float | None = Field(default=None, ge=50, le=260)
    genre: str | None = Field(default=None, max_length=20)
    date_naissance: str | None = None  # ISO date au format YYYY-MM-DD
