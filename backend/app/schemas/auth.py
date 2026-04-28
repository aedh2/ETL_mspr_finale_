from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class LoginRequest(BaseModel):
    identifiant: str = Field(min_length=1)
    mot_de_passe: str = Field(min_length=1)


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    nom_utilisateur: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=255)
    mot_de_passe: str = Field(min_length=1, max_length=128)
    prenom: str | None = Field(default=None, max_length=120)
    nom: str | None = Field(default=None, max_length=120)
    date_naissance: date | None = None
    genre: Literal["Homme", "Femme", "Autre", "Inconnu"] | None = "Inconnu"
    taille_cm: float | None = Field(default=None, ge=50, le=260)
    organisation_id: int | None = Field(default=None, ge=1)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if "@" not in normalized or "." not in normalized.rsplit("@", 1)[-1]:
            raise ValueError("Email invalide.")
        return normalized

    @field_validator("nom_utilisateur")
    @classmethod
    def validate_nom_utilisateur(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Identifiant requis.")
        return normalized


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

    Volontairement restrictif : pas de role/statut modifiables ici.
    """

    model_config = ConfigDict(extra="forbid")

    nom: str | None = Field(default=None, max_length=120)
    prenom: str | None = Field(default=None, max_length=120)
    nom_utilisateur: str | None = Field(default=None, max_length=80)
    email: str | None = Field(default=None, max_length=255)
    organisation_id: int | None = None
    taille_cm: float | None = Field(default=None, ge=50, le=260)
    genre: str | None = Field(default=None, max_length=20)
    date_naissance: str | None = None  # ISO date au format YYYY-MM-DD
