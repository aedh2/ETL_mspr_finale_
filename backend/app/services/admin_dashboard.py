"""Charts complémentaires des dashboards admin et super-admin."""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import (
    ControleQualiteDonnee,
    ExecutionEtl,
    LotDonnees,
    Organisation,
    RegleQualite,
    SourceDonnees,
    Utilisateur,
)


def quality_by_source(db: Session) -> list[dict[str, Any]]:
    rows = db.execute(
        select(
            SourceDonnees.source_id,
            SourceDonnees.nom,
            func.avg(ExecutionEtl.taux_qualite).label("qualite_moy"),
            func.count(ExecutionEtl.execution_id).label("nb_executions"),
        )
        .join(ExecutionEtl, ExecutionEtl.source_id == SourceDonnees.source_id)
        .group_by(SourceDonnees.source_id, SourceDonnees.nom)
        .order_by(SourceDonnees.nom)
    ).all()
    return [
        {
            "source_id": r.source_id,
            "nom": r.nom,
            "qualite_moy": float(r.qualite_moy) if r.qualite_moy is not None else None,
            "nb_executions": int(r.nb_executions),
        }
        for r in rows
    ]


def rejects_by_lot(db: Session, limit: int = 20) -> list[dict[str, Any]]:
    rows = db.execute(
        select(
            LotDonnees.lot_id,
            LotDonnees.nom_lot,
            func.count(ControleQualiteDonnee.controle_id).label("nb_rejets"),
        )
        .join(ControleQualiteDonnee, ControleQualiteDonnee.lot_id == LotDonnees.lot_id)
        .where(ControleQualiteDonnee.decision_finale == "REJET")
        .group_by(LotDonnees.lot_id, LotDonnees.nom_lot)
        .order_by(func.count(ControleQualiteDonnee.controle_id).desc())
        .limit(limit)
    ).all()
    return [
        {"lot_id": r.lot_id, "nom_lot": r.nom_lot, "nb_rejets": int(r.nb_rejets)} for r in rows
    ]


def imports_volume(db: Session, granularity: str = "day", days: int = 90) -> list[dict[str, Any]]:
    fmt = "%Y-%m-%d" if granularity == "day" else ("%x-W%v" if granularity == "week" else "%Y-%m-01")
    bucket = func.date_format(ExecutionEtl.demarre_le, fmt).label("bucket")
    since = datetime.utcnow() - timedelta(days=days)
    rows = db.execute(
        select(
            bucket,
            func.coalesce(func.sum(ExecutionEtl.lignes_lues), 0).label("lignes_lues"),
            func.coalesce(func.sum(ExecutionEtl.lignes_valides), 0).label("lignes_valides"),
            func.coalesce(func.sum(ExecutionEtl.nb_rejets), 0).label("nb_rejets"),
        )
        .where(ExecutionEtl.demarre_le >= since)
        .group_by("bucket")
        .order_by("bucket")
    ).all()
    return [
        {
            "bucket": str(r.bucket),
            "lignes_lues": int(r.lignes_lues),
            "lignes_valides": int(r.lignes_valides),
            "nb_rejets": int(r.nb_rejets),
        }
        for r in rows
    ]


def users_by_organisation(db: Session) -> list[dict[str, Any]]:
    rows = db.execute(
        select(
            Organisation.organisation_id,
            Organisation.nom,
            func.count(Utilisateur.utilisateur_id).label("nb_users"),
        )
        .join(Utilisateur, Utilisateur.organisation_id == Organisation.organisation_id, isouter=True)
        .group_by(Organisation.organisation_id, Organisation.nom)
        .order_by(func.count(Utilisateur.utilisateur_id).desc())
    ).all()
    return [
        {"organisation_id": r.organisation_id, "nom": r.nom, "nb_users": int(r.nb_users)} for r in rows
    ]


def top_broken_rules(db: Session, limit: int = 10) -> list[dict[str, Any]]:
    rows = db.execute(
        select(
            RegleQualite.regle_id,
            RegleQualite.code_regle,
            RegleQualite.severite,
            func.count(ControleQualiteDonnee.controle_id).label("nb"),
        )
        .join(ControleQualiteDonnee, ControleQualiteDonnee.regle_id == RegleQualite.regle_id)
        .group_by(RegleQualite.regle_id, RegleQualite.code_regle, RegleQualite.severite)
        .order_by(func.count(ControleQualiteDonnee.controle_id).desc())
        .limit(limit)
    ).all()
    return [
        {
            "regle_id": r.regle_id,
            "code_regle": r.code_regle,
            "severite": r.severite,
            "nb": int(r.nb),
        }
        for r in rows
    ]


# ---------- super-admin ----------


def quality_by_organisation(db: Session) -> list[dict[str, Any]]:
    """Pour chaque organisation, taux qualité moyen pondéré par les exécutions de leurs sources."""
    # Approche pragmatique : on regroupe par source (couverte par chart_quality_by_source) et
    # on rapproche organisations -> utilisateurs -> impossible directement avec le schéma actuel.
    # En attendant, on agrège qualité moyenne par source et on retourne tel quel.
    return quality_by_source(db)


def volumes_by_source(db: Session) -> list[dict[str, Any]]:
    rows = db.execute(
        select(
            SourceDonnees.source_id,
            SourceDonnees.nom,
            func.coalesce(func.sum(ExecutionEtl.lignes_lues), 0).label("volume"),
        )
        .join(ExecutionEtl, ExecutionEtl.source_id == SourceDonnees.source_id, isouter=True)
        .group_by(SourceDonnees.source_id, SourceDonnees.nom)
        .order_by(func.coalesce(func.sum(ExecutionEtl.lignes_lues), 0).desc())
    ).all()
    return [
        {"source_id": r.source_id, "nom": r.nom, "volume": int(r.volume)} for r in rows
    ]


def failed_executions(db: Session, limit: int = 20) -> list[dict[str, Any]]:
    rows = db.execute(
        select(ExecutionEtl)
        .where(ExecutionEtl.statut.in_(["ECHEC", "ERREUR", "FAILED"]))
        .order_by(ExecutionEtl.demarre_le.desc())
        .limit(limit)
    ).scalars().all()
    return [
        {
            "execution_id": e.execution_id,
            "source_id": e.source_id,
            "statut": e.statut,
            "demarre_le": e.demarre_le,
            "termine_le": e.termine_le,
            "nb_rejets": e.nb_rejets,
            "taux_qualite": e.taux_qualite,
            "message": e.message,
        }
        for e in rows
    ]


def blocked_lots(db: Session, limit: int = 20) -> list[dict[str, Any]]:
    from app.db.models import ControleQualiteDonnee

    nb_bloquants_subq = (
        select(func.count(ControleQualiteDonnee.controle_id))
        .where(
            ControleQualiteDonnee.lot_id == LotDonnees.lot_id,
            ControleQualiteDonnee.est_bloquant.is_(True),
        )
        .correlate(LotDonnees)
        .scalar_subquery()
    )
    rows = db.execute(
        select(LotDonnees, nb_bloquants_subq.label("nb_bloquants"))
        .where(LotDonnees.statut.in_(["EN_ATTENTE", "REJETE", "BLOQUE"]))
        .order_by(LotDonnees.lot_id.desc())
        .limit(limit)
    ).all()
    return [
        {
            "lot_id": l.lot_id,
            "nom_lot": l.nom_lot,
            "statut": l.statut,
            "execution_id": l.execution_id,
            "source_id": l.source_id,
            "cree_le": l.cree_le,
            "nb_bloquants": int(nb or 0),
        }
        for l, nb in rows
    ]
