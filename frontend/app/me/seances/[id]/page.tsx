"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Dumbbell, Flame, Plus, Repeat, Timer, Weight } from "lucide-react";
import { BarSeries } from "@/src/components/charts/BarSeries";
import { Button } from "@/src/components/ui/button";
import { ChartCard } from "@/src/components/ui/cards";
import { DataTable, type Column } from "@/src/components/ui/data-table";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { AddEntryModal } from "@/src/features/me/pages/_shared";
import { useSeance, useSeanceExercices } from "@/src/features/seances/hooks";
import { formatDate, formatNumber } from "@/src/lib/format";
import type { SeanceExercice } from "@/src/types/domain";

export default function Page() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [addingEx, setAddingEx] = useState(false);
  const seance = useSeance(id);
  const exercices = useSeanceExercices(id);

  if (seance.isLoading) return <LoadingState label="Chargement de la seance..." />;
  if (seance.isError)
    return <ErrorState message={seance.error.message} onRetry={() => seance.refetch()} />;

  const data = seance.data;
  const rows = exercices.data || [];
  const totalRepetitions = rows.reduce(
    (sum, row) => sum + (row.series_nb || 0) * (row.repetitions_nb || 0),
    0
  );
  const totalVolume = rows.reduce(
    (sum, row) =>
      sum + (row.series_nb || 0) * (row.repetitions_nb || 0) * (row.charge_kg || 0),
    0
  );
  const totalCalories = rows.reduce(
    (sum, row) => sum + (row.calories_brulees_estimees || 0),
    0
  );

  const columns: Column<SeanceExercice>[] = [
    {
      key: "ordre",
      header: "#",
      render: (row) => <span className="tabular">{row.ordre_exercice ?? "—"}</span>
    },
    {
      key: "exercice",
      header: "Exercice",
      render: (row) => (
        <div style={{ display: "grid", gap: 2 }}>
          <strong style={{ fontFamily: "var(--font-display)" }}>{row.exercice.nom}</strong>
          <span className="muted" style={{ fontSize: 12 }}>
            {[row.exercice.body_part_principale, row.exercice.equipement_principal]
              .filter(Boolean)
              .join(" · ") || "—"}
          </span>
        </div>
      )
    },
    {
      key: "series",
      header: "Séries × Rép",
      align: "right",
      render: (row) => (
        <span className="tabular">
          {row.series_nb ?? "—"} × {row.repetitions_nb ?? "—"}
        </span>
      )
    },
    {
      key: "charge",
      header: "Charge",
      align: "right",
      render: (row) => formatNumber(row.charge_kg, " kg")
    },
    {
      key: "duree",
      header: "Durée",
      align: "right",
      render: (row) => formatNumber(row.duree_min, " min")
    },
    {
      key: "calories",
      header: "Calories",
      align: "right",
      render: (row) => formatNumber(row.calories_brulees_estimees, " kcal")
    }
  ];

  return (
    <section className="page-section">
      <Link href="/me/seances" className="back-link">
        <ArrowLeft size={14} /> Retour aux séances
      </Link>
      <header className="detail-hero">
        <span className="eyebrow">Séance · {formatDate(data?.date_seance)}</span>
        <h1>
          <em>{data?.type_entrainement || "Entraînement"}</em>
        </h1>
        <p className="lede">
          {data?.niveau_experience
            ? `Niveau ${data.niveau_experience.toLowerCase()}.`
            : "Niveau non renseigné."}{" "}
          {data?.frequence_entrainement_j_sem
            ? `Fréquence ${data.frequence_entrainement_j_sem}×/semaine.`
            : ""}
        </p>
        <div className="hero-meta">
          <div className="kv">
            <span>Durée</span>
            <strong>{formatNumber(data?.duree_seance_min, " min")}</strong>
          </div>
          <div className="kv">
            <span>Calories totales</span>
            <strong>{formatNumber(data?.calories_brulees_total, " kcal")}</strong>
          </div>
          <div className="kv">
            <span>Hydratation</span>
            <strong>{formatNumber(data?.eau_l, " L")}</strong>
          </div>
          <div className="kv">
            <span>Exercices</span>
            <strong>{rows.length}</strong>
          </div>
        </div>
      </header>

      <div className="kv-grid">
        <div className="kv">
          <span className="label">Volume total</span>
          <span className="value">{formatNumber(totalVolume, " kg")}</span>
          <span className="hint">séries × répétitions × charge</span>
        </div>
        <div className="kv">
          <span className="label">Répétitions cumulées</span>
          <span className="value">{formatNumber(totalRepetitions)}</span>
          <span className="hint">sur {rows.length} exercice{rows.length > 1 ? "s" : ""}</span>
        </div>
        <div className="kv">
          <span className="label">Calories estimées</span>
          <span className="value">{formatNumber(totalCalories, " kcal")}</span>
          <span className="hint">somme par exercice</span>
        </div>
        <div className="kv">
          <span className="label">Durée moyenne</span>
          <span className="value">
            {formatNumber(
              rows.length
                ? rows.reduce((s, r) => s + (r.duree_min || 0), 0) / rows.length
                : null,
              " min"
            )}
          </span>
          <span className="hint">par exercice</span>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="chart-grid">
          <ChartCard title="Calories par exercice">
            <BarSeries
              data={rows.map((r) => ({ nom: r.exercice.nom, kcal: r.calories_brulees_estimees ?? 0 }))}
              xKey="nom"
              series={[{ key: "kcal", label: "Calories", color: "#dc2626" }]}
            />
          </ChartCard>
          <ChartCard title="Duree par exercice">
            <BarSeries
              data={rows.map((r) => ({ nom: r.exercice.nom, min: r.duree_min ?? 0 }))}
              xKey="nom"
              series={[{ key: "min", label: "Duree (min)", color: "#2563eb" }]}
            />
          </ChartCard>
          <ChartCard title="Volume par exercice">
            <BarSeries
              data={rows.map((r) => ({
                nom: r.exercice.nom,
                volume: (r.series_nb || 0) * (r.repetitions_nb || 0) * (r.charge_kg || 0)
              }))}
              xKey="nom"
              series={[{ key: "volume", label: "Volume (kg)", color: "#0f766e" }]}
            />
          </ChartCard>
        </div>
      ) : null}

      <div className="section-rule" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ display: "inline" }}>Exercices</h3>{" "}
          <small>{rows.length} ligne{rows.length > 1 ? "s" : ""}</small>
        </div>
        <Button onClick={() => setAddingEx(true)}><Plus size={16} /> Ajouter exercice</Button>
      </div>
      <AddEntryModal
        open={addingEx}
        onClose={() => setAddingEx(false)}
        title="Ajouter un exercice a la seance"
        path="/api/seances-exercices"
        invalidateKey={`/api/me/seances/${id}/exercices`}
        initialValues={{ seance_id: String(id || "") }}
        fields={[
          { name: "seance_id", label: "Seance ID", type: "number", required: true },
          { name: "exercice_id", label: "Exercice ID (catalogue)", type: "number", required: true },
          { name: "ordre_exercice", label: "Ordre", type: "number" },
          { name: "series_nb", label: "Series", type: "number" },
          { name: "repetitions_nb", label: "Repetitions", type: "number" },
          { name: "charge_kg", label: "Charge (kg)", type: "number", step: "0.1" },
          { name: "duree_min", label: "Duree (min)", type: "number", step: "0.1" },
          { name: "calories_brulees_estimees", label: "Calories", type: "number", step: "0.1" },
          { name: "commentaire", label: "Commentaire" }
        ]}
      />

      {exercices.isLoading ? <LoadingState /> : null}
      {exercices.isError ? (
        <ErrorState message={exercices.error.message} onRetry={() => exercices.refetch()} />
      ) : null}
      {!exercices.isLoading && !exercices.isError ? (
        <DataTable
          rows={rows}
          columns={columns}
          getRowKey={(row) => row.seance_exercice_id}
          emptyLabel="Aucun exercice enregistré sur cette séance."
        />
      ) : null}

      <div style={{ display: "flex", gap: 16, color: "var(--muted)", fontSize: 12 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Dumbbell size={13} /> séries
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Repeat size={13} /> répétitions
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Weight size={13} /> charge
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Timer size={13} /> durée
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Flame size={13} /> calories
        </span>
      </div>
    </section>
  );
}
