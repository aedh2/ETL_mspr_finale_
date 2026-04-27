"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flag, Plus } from "lucide-react";
import { useState } from "react";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import { Button } from "@/src/components/ui/button";
import type { Column } from "@/src/components/ui/data-table";
import { DataTable } from "@/src/components/ui/data-table";
import { Pagination } from "@/src/components/ui/pagination";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { StatusBadge } from "@/src/components/ui/badge";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { formatDate } from "@/src/lib/format";
import type { Objectif } from "@/src/types/domain";
import { AddEntryModal, Page } from "./_shared";

export function ObjectifsPage() {
  const [adding, setAdding] = useState(false);
  const client = useQueryClient();
  const actif = useQuery({
    queryKey: ["/api/me/objectifs/actif"],
    queryFn: () =>
      apiRequest<Objectif>("/api/me/objectifs/actif")
        .catch(() => null),
    retry: false
  });
  const list = usePagedApi<Objectif>("/api/me/objectifs");
  const rows = list.data?.data || [];

  const toggleMutation = useMutation({
    mutationFn: ({ id, actif_unique }: { id: number; actif_unique: boolean }) =>
      apiRequest(`/api/objectifs-utilisateur/${id}`, {
        method: "PATCH",
        body: { actif_unique }
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/me/objectifs"] });
      client.invalidateQueries({ queryKey: ["/api/me/objectifs/actif"] });
    }
  });

  const columns: Column<Objectif>[] = [
    { key: "id", header: "ID", render: (row) => row.objectif_id, align: "right" },
    { key: "type", header: "Type", render: (row) => row.type_objectif },
    { key: "debut", header: "Debut", render: (row) => formatDate(row.date_debut) },
    { key: "fin", header: "Fin", render: (row) => formatDate(row.date_fin) },
    { key: "actif", header: "Statut", render: (row) => <StatusBadge value={row.actif_unique ? "ACTIF" : "TERMINE"} /> },
    { key: "comm", header: "Commentaire", render: (row) => row.commentaire || "N/A" },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <div className="row-actions">
          <Button
            variant={row.actif_unique ? "secondary" : "primary"}
            onClick={() => toggleMutation.mutate({ id: row.objectif_id, actif_unique: !row.actif_unique })}
            disabled={toggleMutation.isPending}
          >
            {row.actif_unique ? "Marquer atteint" : "Reactiver"}
          </Button>
        </div>
      )
    }
  ];

  return (
    <Page
      title="Objectifs"
      eyebrow="Suivi"
      actions={<Button onClick={() => setAdding(true)}><Plus size={16} /> Nouvel objectif</Button>}
    >
      <div className="metric-grid">
        <ActiveObjectiveCard objectif={actif.data} loading={actif.isLoading} />
      </div>
      <ChartCard title="Historique des objectifs">
        {list.isLoading ? <LoadingState /> : null}
        {list.isError ? <ErrorState message={list.error.message} onRetry={() => list.refetch()} /> : null}
        {!list.isLoading && !list.isError ? (
          <>
            <DataTable rows={rows} columns={columns} getRowKey={(row) => row.objectif_id} />
            <Pagination meta={list.data?.meta} page={list.page} onPageChange={list.setPage} />
          </>
        ) : null}
      </ChartCard>
      <AddEntryModal
        open={adding}
        onClose={() => setAdding(false)}
        title="Nouvel objectif"
        path="/api/objectifs-utilisateur"
        invalidateKey="/api/me/objectifs"
        initialValues={{ date_debut: new Date().toISOString().slice(0, 10) }}
        fields={[
          { name: "type_objectif", label: "Type d'objectif", required: true },
          { name: "date_debut", label: "Date debut", type: "date" },
          { name: "date_fin", label: "Date fin", type: "date" },
          { name: "commentaire", label: "Commentaire" }
        ]}
      />
    </Page>
  );
}

function ActiveObjectiveCard({ objectif, loading }: { objectif: Objectif | null | undefined; loading: boolean }) {
  if (loading) return <MetricCard label="Objectif actif" value="..." icon={Flag} />;
  if (!objectif) return <MetricCard label="Objectif actif" value="Aucun" icon={Flag} />;
  const horizon = [formatDate(objectif.date_debut), formatDate(objectif.date_fin)].filter(Boolean).join(" → ");
  return (
    <article className="metric-card" style={{ gridColumn: "span 2" }}>
      <header>
        <span className="muted">Objectif actif</span>
        <Flag size={18} />
      </header>
      <strong style={{ fontFamily: "var(--font-display)" }}>{objectif.type_objectif}</strong>
      {horizon ? <span className="muted tabular">{horizon}</span> : null}
      {objectif.commentaire ? <small className="muted">{objectif.commentaire}</small> : null}
    </article>
  );
}
