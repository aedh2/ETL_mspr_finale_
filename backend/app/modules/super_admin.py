"""Routes super-admin : monitoring + dashboards globaux.

L'admin générique CRUD sur organisations / sources-donnees est conservé via
api.py — on ajoute ici les vues d'agrégation et le monitoring.
"""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.security import require_roles
from app.db.models import Utilisateur
from app.db.session import get_db
from app.services import admin_dashboard

router = APIRouter(prefix="/super-admin", tags=["super-admin"])


@router.get("/monitoring/etl")
def monitoring_etl(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles("SUPER_ADMIN")),
) -> dict[str, Any]:
    return {
        "data": {
            "executions_echec": admin_dashboard.failed_executions(db, limit),
            "lots_bloques": admin_dashboard.blocked_lots(db, limit),
        }
    }


@router.get("/monitoring/qualite")
def monitoring_qualite(
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles("SUPER_ADMIN")),
) -> dict[str, Any]:
    return {
        "data": {
            "qualite_par_source": admin_dashboard.quality_by_source(db),
            "volumes_par_source": admin_dashboard.volumes_by_source(db),
        }
    }


@router.get("/dashboard/charts/quality-by-organisation")
def super_admin_quality_by_organisation(
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles("SUPER_ADMIN")),
) -> dict[str, Any]:
    return {"data": admin_dashboard.quality_by_organisation(db)}


@router.get("/dashboard/charts/volumes-by-source")
def super_admin_volumes_by_source(
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles("SUPER_ADMIN")),
) -> dict[str, Any]:
    return {"data": admin_dashboard.volumes_by_source(db)}
