"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BarSeries } from "@/src/components/charts/BarSeries";
import { ChartCard } from "@/src/components/ui/cards";
import { DataTable, type Column } from "@/src/components/ui/data-table";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { usePlat, usePlatLignes } from "@/src/features/nutrition/hooks";
import { formatDate, formatNumber } from "@/src/lib/format";
import type { PlatLigne } from "@/src/types/domain";

export default function Page() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const plat = usePlat(id);
  const lignes = usePlatLignes(id);

  if (plat.isLoading) return <LoadingState label="Chargement du plat..." />;
  if (plat.isError) return <ErrorState message={plat.error.message} onRetry={() => plat.refetch()} />;

  const data = plat.data;
  const rows = lignes.data || [];
  const sommeLignes =
    data?.somme_lignes_kcal ?? rows.reduce((s, r) => s + (r.calories_kcal || 0), 0);
  const totales = data?.calories_totales_kcal || 0;
  const ecart = totales - (sommeLignes || 0);
  const incoherent = data?.coherence_calories === false || Math.abs(ecart) > 5;

  const columns: Column<PlatLigne>[] = [
    {
      key: "aliment",
      header: "Aliment",
      render: (row) => (
        <div style={{ display: "grid", gap: 2 }}>
          <strong style={{ fontFamily: "var(--font-display)" }}>
            {row.aliment?.nom || row.aliment_nom_libre || `Aliment #${row.aliment_id ?? "—"}`}
          </strong>
          {row.aliment?.categorie ? (
            <span className="muted" style={{ fontSize: 12 }}>
              {row.aliment.categorie}
            </span>
          ) : null}
        </div>
      )
    },
    {
      key: "quantite",
      header: "Quantité",
      align: "right",
      render: (row) => `${formatNumber(row.quantite)} ${row.unite_quantite || ""}`.trim()
    },
    {
      key: "kcal",
      header: "Calories",
      align: "right",
      render: (row) => formatNumber(row.calories_kcal, " kcal")
    },
    {
      key: "prot",
      header: "Protéines",
      align: "right",
      render: (row) => formatNumber(row.aliment?.proteines_g, " g")
    },
    {
      key: "gluc",
      header: "Glucides",
      align: "right",
      render: (row) => formatNumber(row.aliment?.glucides_g, " g")
    },
    {
      key: "lip",
      header: "Lipides",
      align: "right",
      render: (row) => formatNumber(row.aliment?.lipides_g, " g")
    }
  ];

  return (
    <section className="page-section">
      <Link href="/me/journal-alimentaire" className="back-link">
        <ArrowLeft size={14} /> Retour au journal
      </Link>

      <header className="detail-hero">
        <span className="eyebrow">
          {data?.type_repas || "Repas"} · {formatDate(data?.consomme_le)}
        </span>
        <h1>
          <em>{data?.nom_plat || `Plat #${data?.plat_id ?? id}`}</em>
        </h1>
        <p className="lede">
          Décomposition des lignes alimentaires et contrôle de cohérence calorique.
        </p>
        <div className="hero-meta">
          <div className="kv">
            <span>Calories déclarées</span>
            <strong>{formatNumber(totales, " kcal")}</strong>
          </div>
          <div className="kv">
            <span>Somme des lignes</span>
            <strong>{formatNumber(sommeLignes, " kcal")}</strong>
          </div>
          <div className="kv">
            <span>Écart</span>
            <strong style={{ color: incoherent ? "var(--accent)" : undefined }}>
              {ecart >= 0 ? "+" : ""}
              {formatNumber(ecart, " kcal")}
            </strong>
          </div>
          <div className="kv">
            <span>Lignes</span>
            <strong>{rows.length}</strong>
          </div>
        </div>
      </header>

      {incoherent ? (
        <div className="callout">
          <strong>Incohérence détectée.</strong> Le total annoncé du plat diffère de la somme
          des lignes alimentaires de plus de 5 kcal — vérifier les quantités saisies.
        </div>
      ) : null}

      {rows.length > 0 ? (
        <ChartCard title="Calories par aliment">
          <BarSeries
            data={rows.map((r) => ({
              nom: r.aliment?.nom || r.aliment_nom_libre || `#${r.aliment_id ?? "?"}`,
              kcal: r.calories_kcal ?? 0
            }))}
            xKey="nom"
            series={[{ key: "kcal", label: "Calories", color: "#0f766e" }]}
          />
        </ChartCard>
      ) : null}

      <div className="section-rule">
        <h3>Lignes alimentaires</h3>
        <small>
          {rows.length} ligne{rows.length > 1 ? "s" : ""}
        </small>
      </div>

      {lignes.isLoading ? <LoadingState /> : null}
      {lignes.isError ? (
        <ErrorState message={lignes.error.message} onRetry={() => lignes.refetch()} />
      ) : null}
      {!lignes.isLoading && !lignes.isError ? (
        <DataTable
          rows={rows}
          columns={columns}
          getRowKey={(row) => row.journal_id}
          emptyLabel="Aucune ligne alimentaire pour ce plat."
        />
      ) : null}
    </section>
  );
}
