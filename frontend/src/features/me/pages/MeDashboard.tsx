"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Activity, Bed, Camera, Dumbbell, Flag, Flame, Salad, Scale, Weight } from "lucide-react";
import { LineSeries } from "@/src/components/charts/LineSeries";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { compactDate, formatDate, formatNumber } from "@/src/lib/format";
import type {
  JournalAlimentaire,
  MeDashboard,
  MesureBiometrique,
  Objectif,
  ProgressionPhoto,
  Seance,
  SommeilSante
} from "@/src/types/domain";
import { Page } from "./_shared";

export function MeDashboardPage() {
  const dashboard = useQuery({
    queryKey: ["me-dashboard"],
    queryFn: () => apiRequest<MeDashboard>("/api/me/dashboard")
  });
  const biometrie = usePagedApi<MesureBiometrique>("/api/me/mesures-biometriques");
  const sommeil = usePagedApi<SommeilSante>("/api/me/sommeil-sante");
  const seances = usePagedApi<Seance>("/api/me/seances");
  const journal = usePagedApi<JournalAlimentaire>("/api/me/journal-alimentaire");
  const photos = usePagedApi<ProgressionPhoto>("/api/me/photos");
  const objectif = useQuery({
    queryKey: ["/api/me/objectifs/actif"],
    queryFn: () =>
      apiRequest<Objectif>("/api/me/objectifs/actif")
        .catch(() => null),
    retry: false
  });

  if (dashboard.isLoading) return <LoadingState />;
  if (dashboard.isError) return <ErrorState message={dashboard.error.message} onRetry={() => dashboard.refetch()} />;
  const data = dashboard.data;

  const weightData = (biometrie.data?.data || [])
    .slice()
    .reverse()
    .map((row) => ({ ...row, label: compactDate(row.mesure_le) }));
  const sleepData = (sommeil.data?.data || [])
    .slice()
    .reverse()
    .map((row) => ({ ...row, label: compactDate(row.mesure_le) }));

  const recentSeances = (seances.data?.data || []).slice(0, 4);
  const recentMeals = (journal.data?.data || []).slice(0, 5);
  const latestPhoto = (photos.data?.data || [])[0];

  return (
    <Page eyebrow="Synthese personnelle" title="Tableau de bord">
      <div className="metric-grid">
        <MetricCard label="Poids" value={formatNumber(data?.dernier_poids_kg, " kg")} icon={Weight} />
        <MetricCard label="IMC" value={formatNumber(data?.dernier_imc)} icon={Scale} />
        <MetricCard label="Sommeil" value={formatNumber(data?.derniere_duree_sommeil_h, " h")} icon={Bed} />
        <MetricCard label="Seances" value={data?.nb_seances ?? 0} icon={Dumbbell} />
        <MetricCard label="Plats" value={data?.nb_plats ?? 0} icon={Salad} />
        <MetricCard label="Calories journal" value={formatNumber(data?.calories_journal, " kcal")} icon={Flame} />
      </div>

      <div className="chart-grid">
        <ChartCard title="Evolution poids / IMC">
          <LineSeries
            data={weightData}
            xKey="label"
            series={[
              { key: "poids_kg", label: "Poids", color: "#2563eb" },
              { key: "imc", label: "IMC", color: "#0f766e" }
            ]}
          />
        </ChartCard>
        <ChartCard title="Sommeil">
          <LineSeries
            data={sleepData}
            xKey="label"
            series={[{ key: "duree_sommeil_h", label: "Sommeil (h)", color: "#7c3aed" }]}
          />
        </ChartCard>
      </div>

      <div className="chart-grid">
        <ChartCard title="Objectif actif">
          {objectif.data ? (
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Flag size={18} />
                <strong style={{ fontFamily: "var(--font-display)" }}>{objectif.data.type_objectif}</strong>
              </div>
              <span className="muted tabular">
                {[formatDate(objectif.data.date_debut), formatDate(objectif.data.date_fin)]
                  .filter(Boolean)
                  .join(" → ") || "Sans horizon"}
              </span>
              {objectif.data.commentaire ? <small className="muted">{objectif.data.commentaire}</small> : null}
              <Link href="/me/objectifs" className="row-link">Voir l&apos;historique</Link>
            </div>
          ) : (
            <div className="muted">Aucun objectif actif. <Link className="row-link" href="/me/objectifs">Voir tous les objectifs</Link></div>
          )}
        </ChartCard>

        <ChartCard title="Derniere photo de progression">
          {latestPhoto ? (
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Camera size={18} />
                <strong style={{ fontFamily: "var(--font-display)" }}>{latestPhoto.type_photo || "Photo"}</strong>
              </div>
              <span className="muted tabular">{formatDate(latestPhoto.prise_le)}</span>
              {latestPhoto.commentaire ? <small className="muted">{latestPhoto.commentaire}</small> : null}
              <Link href="/me/photos" className="row-link">Galerie</Link>
            </div>
          ) : (
            <div className="muted">Aucune photo enregistree.</div>
          )}
        </ChartCard>
      </div>

      <div className="chart-grid">
        <ChartCard title="Dernieres seances">
          {recentSeances.length === 0 ? (
            <div className="muted">Aucune seance recente.</div>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {recentSeances.map((seance) => (
                <li key={seance.seance_id} style={{ display: "flex", justifyContent: "space-between", gap: 12, paddingBottom: 8, borderBottom: "1px solid var(--rule)" }}>
                  <Link className="row-link" href={`/me/seances/${seance.seance_id}`}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}>
                      <Activity size={14} style={{ display: "inline", marginRight: 6 }} />
                      {seance.type_entrainement || "Seance"}
                    </span>
                  </Link>
                  <span className="tabular muted">
                    {formatDate(seance.date_seance)} · {formatNumber(seance.duree_seance_min, " min")} · {formatNumber(seance.calories_brulees_total, " kcal")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
        <ChartCard title="Derniers repas">
          {recentMeals.length === 0 ? (
            <div className="muted">Aucun repas enregistre.</div>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              {recentMeals.map((meal) => (
                <li key={meal.journal_id} style={{ display: "flex", justifyContent: "space-between", gap: 12, paddingBottom: 8, borderBottom: "1px solid var(--rule)" }}>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 500 }}>
                    <Salad size={14} style={{ display: "inline", marginRight: 6 }} />
                    {meal.aliment_nom_libre || meal.type_repas || "Aliment"}
                  </span>
                  <span className="tabular muted">
                    {formatDate(meal.consomme_le)} · {formatNumber(meal.calories_kcal, " kcal")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
    </Page>
  );
}
