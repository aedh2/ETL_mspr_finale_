"""Routes admin : utilisateurs, ETL workflow, qualité, dashboard charts."""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Literal

from fastapi import APIRouter, Body, Depends, Query
from sqlalchemy.orm import Session

from app.core.errors import ApiError
from app.core.pagination import PaginationParams, paginated_response, pagination_params
from app.core.security import require_roles
from app.db.models import Utilisateur
from app.db.session import get_db
from app.services import (
    admin_dashboard,
    admin_etl,
    admin_quality,
    admin_users,
)


# Admin (ADMIN ou SUPER_ADMIN)
router = APIRouter(prefix="/admin", tags=["admin"])
ADMIN_ROLES = ("ADMIN", "SUPER_ADMIN")


# ----------- Utilisateurs admin -----------


@router.get("/utilisateurs")
def admin_list_users(
    pagination: PaginationParams = Depends(pagination_params),
    role: str | None = Query(None),
    statut: str | None = Query(None),
    organisation_id: int | None = Query(None),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    filters = {
        "role": role,
        "statut": statut,
        "organisation_id": organisation_id,
        "search": pagination.search,
    }
    rows, total = admin_users.list_users(db, filters, pagination.page, pagination.page_size)
    return paginated_response(
        rows, pagination.page, pagination.page_size, total, filters={**filters, **{"sort_by": pagination.sort_by, "sort_order": pagination.sort_order}}
    )


@router.get("/utilisateurs/{utilisateur_id}/resume")
def admin_user_resume(
    utilisateur_id: int,
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_users.user_resume(db, utilisateur_id)}


@router.patch("/utilisateurs/{utilisateur_id}/statut")
def admin_patch_user_statut(
    utilisateur_id: int,
    statut: str = Body(..., embed=True),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_users.patch_statut(db, utilisateur_id, statut)}


# ----------- ETL : exécutions -----------


@router.get("/etl/executions/{execution_id}")
def admin_execution_detail(
    execution_id: int,
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_etl.execution_detail(db, execution_id)}


# ----------- ETL : lots workflow -----------


@router.patch("/etl/lots/{lot_id}/statut")
def admin_patch_lot_statut(
    lot_id: int,
    statut: str = Body(..., embed=True),
    commentaire: str | None = Body(default=None, embed=True),
    db: Session = Depends(get_db),
    user: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {
        "data": admin_etl.patch_lot_statut(
            db, lot_id, statut, valide_par_id=user.utilisateur_id, commentaire=commentaire
        )
    }


@router.get("/etl/lots/{lot_id}/resume")
def admin_lot_resume(
    lot_id: int,
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_etl.lot_resume(db, lot_id)}


@router.get("/etl/lots/{lot_id}/raw")
def admin_lot_raw(
    lot_id: int,
    pagination: PaginationParams = Depends(pagination_params),
    entite: str | None = Query(None),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    rows, total = admin_etl.list_raw(db, lot_id, entite, pagination.page, pagination.page_size)
    return paginated_response(
        rows, pagination.page, pagination.page_size, total, filters={"entite": entite}
    )


@router.get("/etl/lots/{lot_id}/staging")
def admin_lot_staging(
    lot_id: int,
    pagination: PaginationParams = Depends(pagination_params),
    entite: str | None = Query(None),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    rows, total = admin_etl.list_staging(db, lot_id, entite, pagination.page, pagination.page_size)
    return paginated_response(
        rows, pagination.page, pagination.page_size, total, filters={"entite": entite}
    )


@router.get("/etl/lots/{lot_id}/controles")
def admin_lot_controles(
    lot_id: int,
    pagination: PaginationParams = Depends(pagination_params),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    rows, total = admin_etl.list_controles_lot(db, lot_id, pagination.page, pagination.page_size)
    return paginated_response(rows, pagination.page, pagination.page_size, total)


@router.get("/etl/lots/{lot_id}/impacts")
def admin_lot_impacts(
    lot_id: int,
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_etl.lot_impacts(db, lot_id)}


@router.get("/etl/compare")
def admin_etl_compare(
    lot_id: int = Query(...),
    entite: str = Query(...),
    ref_externe: str = Query(...),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_etl.compare_avant_apres(db, lot_id, entite, ref_externe)}


# ----------- Qualité -----------


def _quality_filters(
    niveau: str | None = Query(None),
    type_controle: str | None = Query(None),
    decision_finale: str | None = Query(None),
    entite: str | None = Query(None),
    lot_id: int | None = Query(None),
    execution_id: int | None = Query(None),
    regle_id: int | None = Query(None),
    nom_champ: str | None = Query(None),
    etape_pipeline: str | None = Query(None),
    source_id: int | None = Query(None),
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
) -> dict[str, Any]:
    return {
        "niveau": niveau,
        "type_controle": type_controle,
        "decision_finale": decision_finale,
        "entite": entite,
        "lot_id": lot_id,
        "execution_id": execution_id,
        "regle_id": regle_id,
        "nom_champ": nom_champ,
        "etape_pipeline": etape_pipeline,
        "source_id": source_id,
        "date_from": datetime.combine(date_from, datetime.min.time()) if date_from else None,
        "date_to": datetime.combine(date_to + timedelta(days=1), datetime.min.time()) if date_to else None,
    }


@router.get("/qualite/controles")
def admin_quality_controles(
    pagination: PaginationParams = Depends(pagination_params),
    filters: dict[str, Any] = Depends(_quality_filters),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    rows, total = admin_quality.list_controles(db, filters, pagination.page, pagination.page_size)
    # Filtres datetime ne sont pas sérialisables ; on les rétroconvertit en str ISO pour l'echo.
    echo_filters = {
        k: (v.isoformat() if hasattr(v, "isoformat") else v)
        for k, v in filters.items()
        if v is not None
    }
    return paginated_response(rows, pagination.page, pagination.page_size, total, filters=echo_filters)


@router.get("/qualite/controles/{controle_id}")
def admin_quality_controle_detail(
    controle_id: int,
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    payload = admin_quality.get_controle(db, controle_id)
    if payload is None:
        raise ApiError(404, "not_found", "Controle introuvable.")
    return {"data": payload}


@router.get("/qualite/kpis")
def admin_quality_kpis(
    filters: dict[str, Any] = Depends(_quality_filters),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.kpis(db, filters)}


@router.get("/qualite/charts/levels")
def admin_quality_chart_levels(
    filters: dict[str, Any] = Depends(_quality_filters),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_levels(db, filters)}


@router.get("/qualite/charts/decisions")
def admin_quality_chart_decisions(
    filters: dict[str, Any] = Depends(_quality_filters),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_decisions(db, filters)}


@router.get("/qualite/charts/top-rules")
def admin_quality_chart_top_rules(
    filters: dict[str, Any] = Depends(_quality_filters),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_top_rules(db, filters, limit)}


@router.get("/qualite/charts/top-fields")
def admin_quality_chart_top_fields(
    filters: dict[str, Any] = Depends(_quality_filters),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_top_fields(db, filters, limit)}


@router.get("/qualite/charts/by-source")
def admin_quality_chart_by_source(
    filters: dict[str, Any] = Depends(_quality_filters),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_by_source(db, filters)}


@router.get("/qualite/charts/by-lot")
def admin_quality_chart_by_lot(
    filters: dict[str, Any] = Depends(_quality_filters),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_by_lot(db, filters, limit)}


@router.get("/qualite/charts/timeline")
def admin_quality_chart_timeline(
    filters: dict[str, Any] = Depends(_quality_filters),
    granularity: Literal["day", "week", "month"] = Query("day"),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_quality.chart_timeline(db, filters, granularity)}


# ----------- Dashboard admin charts -----------


@router.get("/dashboard/charts/quality-by-source")
def admin_dash_quality_by_source(
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_dashboard.quality_by_source(db)}


@router.get("/dashboard/charts/rejects-by-lot")
def admin_dash_rejects_by_lot(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_dashboard.rejects_by_lot(db, limit)}


@router.get("/dashboard/charts/imports-volume")
def admin_dash_imports_volume(
    granularity: Literal["day", "week", "month"] = Query("day"),
    days: int = Query(90, ge=1, le=730),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_dashboard.imports_volume(db, granularity, days)}


@router.get("/dashboard/charts/users-by-organisation")
def admin_dash_users_by_organisation(
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_dashboard.users_by_organisation(db)}


@router.get("/dashboard/charts/top-rules")
def admin_dash_top_rules(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    _: Utilisateur = Depends(require_roles(*ADMIN_ROLES)),
) -> dict[str, Any]:
    return {"data": admin_dashboard.top_broken_rules(db, limit)}
