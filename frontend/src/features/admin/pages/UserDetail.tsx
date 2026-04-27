"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Activity, ArrowLeft, Bed, Camera, Flag, Salad, Weight } from "lucide-react";
import { StatusBadge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import { Field, Select } from "@/src/components/ui/forms";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { apiRequest } from "@/src/lib/api";
import { formatDate, formatNumber } from "@/src/lib/format";
import type { User } from "@/src/types/domain";

type UserResume = {
  utilisateur: User & { organisation?: { organisation_id: number; nom: string } | null };
  compteurs: {
    mesures_biometriques: number;
    mesures_sommeil: number;
    seances: number;
    plats: number;
    photos: number;
    lignes_journal: number;
  };
  derniers_evenements: {
    derniere_mesure_le?: string | null;
    dernier_sommeil_le?: string | null;
    derniere_seance_le?: string | null;
  };
};

const TABS = ["resume", "biometrie", "sommeil", "seances", "nutrition", "photos", "objectifs"] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  resume: "Resume",
  biometrie: "Biometrie",
  sommeil: "Sommeil",
  seances: "Seances",
  nutrition: "Nutrition",
  photos: "Photos",
  objectifs: "Objectifs"
};

export function AdminUserDetailPage({ id }: { id: string }) {
  const client = useQueryClient();
  const query = useQuery({
    enabled: Boolean(id),
    queryKey: ["/api/admin/utilisateurs", id, "resume"],
    queryFn: () =>
      apiRequest<UserResume>(`/api/admin/utilisateurs/${id}/resume`)
  });
  const [tab, setTab] = useState<Tab>("resume");
  const [statut, setStatut] = useState("");

  const statutMutation = useMutation({
    mutationFn: (newStatut: string) =>
      apiRequest(`/api/admin/utilisateurs/${id}/statut`, { method: "PATCH", body: { statut: newStatut } }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/admin/utilisateurs", id, "resume"] });
      client.invalidateQueries({ queryKey: ["/api/utilisateurs"] });
    }
  });

  if (query.isLoading) return <LoadingState label="Chargement de l'utilisateur..." />;
  if (query.isError) return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
  const { utilisateur: user, compteurs, derniers_evenements } = query.data!;

  return (
    <section className="page-section">
      <Link href="/admin/utilisateurs" className="back-link">
        <ArrowLeft size={14} /> Retour aux utilisateurs
      </Link>

      <header className="detail-hero">
        <span className="eyebrow">Utilisateur · #{user.utilisateur_id}</span>
        <h1><em>{user.prenom || user.nom_utilisateur} {user.nom || ""}</em></h1>
        <div className="hero-meta">
          <div className="kv"><span>Identifiant</span><strong>{user.nom_utilisateur}</strong></div>
          <div className="kv"><span>Email</span><strong>{user.email || "—"}</strong></div>
          <div className="kv"><span>Role</span><strong><StatusBadge value={user.role} /></strong></div>
          <div className="kv"><span>Statut</span><strong><StatusBadge value={user.statut} /></strong></div>
          <div className="kv"><span>Organisation</span><strong>{user.organisation?.nom || "—"}</strong></div>
        </div>
        <div className="filter-bar" style={{ marginTop: 12 }}>
          <Field label="Modifier le statut">
            <Select value={statut} onChange={(event) => setStatut(event.target.value)}>
              <option value="">Choisir...</option>
              <option value="ACTIF">ACTIF</option>
              <option value="SUSPENDU">SUSPENDU</option>
              <option value="ARCHIVE">ARCHIVE</option>
            </Select>
          </Field>
          <Button
            type="button"
            disabled={!statut || statutMutation.isPending}
            onClick={() => statutMutation.mutate(statut)}
          >
            Appliquer
          </Button>
        </div>
      </header>

      <div className="tab-bar">
        {TABS.map((key) => (
          <Button key={key} variant={tab === key ? "primary" : "secondary"} onClick={() => setTab(key)} type="button">
            {TAB_LABELS[key]}
          </Button>
        ))}
      </div>

      {tab === "resume" ? (
        <>
          <div className="metric-grid">
            <MetricCard label="Mesures biometriques" value={formatNumber(compteurs.mesures_biometriques)} icon={Weight} />
            <MetricCard label="Mesures sommeil" value={formatNumber(compteurs.mesures_sommeil)} icon={Bed} />
            <MetricCard label="Seances" value={formatNumber(compteurs.seances)} icon={Activity} />
            <MetricCard label="Plats" value={formatNumber(compteurs.plats)} icon={Salad} />
            <MetricCard label="Photos" value={formatNumber(compteurs.photos)} icon={Camera} />
            <MetricCard label="Lignes journal" value={formatNumber(compteurs.lignes_journal)} icon={Salad} />
          </div>
          <ChartCard title="Derniers evenements">
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              <li><span className="muted">Derniere mesure :</span> {formatDate(derniers_evenements.derniere_mesure_le) || "—"}</li>
              <li><span className="muted">Dernier sommeil :</span> {formatDate(derniers_evenements.dernier_sommeil_le) || "—"}</li>
              <li><span className="muted">Derniere seance :</span> {formatDate(derniers_evenements.derniere_seance_le) || "—"}</li>
            </ul>
          </ChartCard>
          <ChartCard title="Profil">
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
              <li><span className="muted">Date de naissance :</span> {formatDate(user.date_naissance) || "—"}</li>
              <li><span className="muted">Genre :</span> {user.genre || "—"}</li>
              <li><span className="muted">Taille :</span> {formatNumber(user.taille_cm, " cm")}</li>
              <li><span className="muted">Inscrit le :</span> {formatDate(user.cree_le) || "—"}</li>
              <li><span className="muted">Derniere modification :</span> {formatDate(user.modifie_le) || "—"}</li>
            </ul>
          </ChartCard>
        </>
      ) : (
        <ChartCard title={TAB_LABELS[tab]}>
          <div className="muted">
            <Flag size={14} style={{ display: "inline", marginRight: 6 }} />
            Vue détaillée par utilisateur — endpoint backend dédié à confirmer (`/api/admin/utilisateurs/{id}/{tab}` non encore exposé).
            Les compteurs sont disponibles dans l&apos;onglet <button type="button" className="row-link" style={{ background: "none", border: 0, padding: 0 }} onClick={() => setTab("resume")}>Resume</button>.
          </div>
        </ChartCard>
      )}
    </section>
  );
}

