"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Bed, Camera, ChevronRight, Dumbbell, Flame, Salad, Scale, Target, Weight } from "lucide-react";
import { LineSeries } from "@/src/components/charts/LineSeries";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import { EmptyState, ErrorState, LoadingState } from "@/src/components/ui/states";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { compactDate, formatDate, formatNumber } from "@/src/lib/format";
import type {
  MeDashboard,
  MesureBiometrique,
  Objectif,
  Plat,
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
  const biometrie = usePagedApi<MesureBiometrique>("/api/me/mesures-biometriques", {}, 12);
  const sommeil = usePagedApi<SommeilSante>("/api/me/sommeil-sante", {}, 12);
  const seances = usePagedApi<Seance>("/api/me/seances", {}, 6);
  const plats = usePagedApi<Plat>("/api/me/plats", {}, 6);
  const photos = usePagedApi<ProgressionPhoto>("/api/me/photos", {}, 12);
  const objectif = useQuery({
    queryKey: ["/api/me/objectifs/actif"],
    queryFn: () => apiRequest<Objectif>("/api/me/objectifs/actif").catch(() => null),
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
  const recentMeals = (data?.derniers_repas || plats.data?.data || []).slice(0, 5);
  const latestPhoto = data?.derniere_photo || (photos.data?.data || [])[0];
  const activeObjectif = objectif.data || data?.objectif_actif || null;

  return (
    <Page eyebrow="Synthese personnelle" title="Tableau de bord">
      <div className="metric-grid metric-grid-dashboard">
        <MetricCard label="Poids" value={formatNumber(data?.dernier_poids_kg, " kg")} icon={Weight} />
        <MetricCard label="IMC" value={formatNumber(data?.dernier_imc)} icon={Scale} />
        <MetricCard label="Sommeil" value={formatNumber(data?.derniere_duree_sommeil_h, " h")} icon={Bed} />
        <MetricCard label="Seances" value={data?.nb_seances ?? 0} icon={Dumbbell} />
        <MetricCard label="Plats" value={data?.nb_plats ?? 0} icon={Salad} />
        <MetricCard label="Calories journal" value={formatNumber(data?.calories_journal, " kcal")} icon={Flame} />
      </div>

      <div className="chart-grid">
        <ChartCard title="Evolution poids / IMC" expandable data={weightData}>
          <LineSeries
            data={weightData}
            xKey="label"
            series={[
              { key: "poids_kg", label: "Poids", color: "#2563eb" },
              { key: "imc", label: "IMC", color: "#0f766e" }
            ]}
          />
        </ChartCard>
        <ChartCard title="Sommeil" expandable data={sleepData}>
          <LineSeries
            data={sleepData}
            xKey="label"
            series={[{ key: "duree_sommeil_h", label: "Sommeil (h)", color: "#7c3aed" }]}
          />
        </ChartCard>
      </div>

      <div className="dashboard-secondary-grid">
        <ChartCard title="Objectif actif">
          {activeObjectif ? (
            <div className="dashboard-objective-card">
              <div className="dashboard-objective-head">
                <div className="dashboard-avatar dashboard-avatar-sm">
                  <Target size={18} />
                </div>
                <div>
                  <strong>{activeObjectif.type_objectif}</strong>
                  <div className="muted">
                    {activeObjectif.statut_objectif || (activeObjectif.actif_unique ? "EN_COURS" : "TERMINE")}
                  </div>
                </div>
              </div>
              <div className="dashboard-meta-grid">
                <span><strong>Debut</strong>{formatDate(activeObjectif.date_debut)}</span>
                <span><strong>Fin</strong>{formatDate(activeObjectif.date_fin) || "En cours"}</span>
              </div>
              {activeObjectif.commentaire ? <p className="muted">{activeObjectif.commentaire}</p> : null}
              <Link href="/me/objectifs" className="row-open-hint">
                Voir les objectifs <ChevronRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="dashboard-empty-card">
              <EmptyState label="Aucun objectif actif pour le moment." />
              <Link href="/me/objectifs" className="row-open-hint">
                Definir un objectif <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Derniere photo de progression">
          {latestPhoto?.photo_url || latestPhoto?.image_url || latestPhoto?.image_path ? (
            <div className="dashboard-photo-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={latestPhoto.photo_url || latestPhoto.image_url || latestPhoto.image_path || ""}
                alt={latestPhoto.type_photo || "Progression"}
                className="dashboard-photo-preview"
                loading="lazy"
              />
              <div className="dashboard-photo-caption">
                <div className="dashboard-photo-title">
                  <Camera size={16} />
                  <strong>{latestPhoto.type_photo || "Progression"}</strong>
                </div>
                <span className="muted">{formatDate(latestPhoto.prise_le)}</span>
                {latestPhoto.commentaire ? <p className="muted">{latestPhoto.commentaire}</p> : null}
                <Link href="/me/photos" className="row-open-hint">
                  Galerie complete <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          ) : (
            <EmptyState label="Aucune photo de progression disponible." />
          )}
        </ChartCard>
      </div>

      <div className="chart-grid">
        <ChartCard title="Dernieres seances">
          {recentSeances.length === 0 ? (
            <EmptyState label="Aucune seance recente." />
          ) : (
            <div className="stack-list">
              {recentSeances.map((seance) => (
                <Link key={seance.seance_id} className="list-row-card" href={`/me/seances/${seance.seance_id}`}>
                  <div>
                    <strong>{seance.type_entrainement || "Seance"}</strong>
                    <div className="muted">{formatDate(seance.date_seance)}</div>
                  </div>
                  <span className="tabular muted">
                    {formatNumber(seance.duree_seance_min, " min")} · {formatNumber(seance.calories_brulees_total, " kcal")}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </ChartCard>

        <ChartCard title="Derniers repas">
          {recentMeals.length === 0 ? (
            <EmptyState label="Aucun repas recent." />
          ) : (
            <div className="stack-list">
              {recentMeals.map((meal) => (
                <Link key={meal.plat_id} className="list-row-card" href={`/me/nutrition/plats/${meal.plat_id}`}>
                  <div>
                    <strong>{meal.nom_plat || meal.type_repas || "Repas"}</strong>
                    <div className="muted">{formatDate(meal.consomme_le)}</div>
                  </div>
                  <span className="tabular muted">
                    {formatNumber(meal.calories_totales_kcal, " kcal")} <ChevronRight size={14} style={{ display: "inline" }} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </ChartCard>
      </div>
    </Page>
  );
}
