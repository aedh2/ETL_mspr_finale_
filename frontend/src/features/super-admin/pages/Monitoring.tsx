"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { BarSeries } from "@/src/components/charts/BarSeries";
import { StatusBadge } from "@/src/components/ui/badge";
import { ChartCard } from "@/src/components/ui/cards";
import { DataTable, type Column } from "@/src/components/ui/data-table";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { apiRequest } from "@/src/lib/api";
import { formatDate, formatNumber } from "@/src/lib/format";
import type { BlockedLot, FailedExecution } from "@/src/types/domain";
import { Page } from "@/src/features/admin/pages/_shared";

type MonitoringEtl = {
  executions_echec: FailedExecution[];
  lots_bloques: BlockedLot[];
};

type QualityBySource = { source_id: number; nom: string; qualite_moy: number | null; nb_executions: number };
type VolumesBySource = { source_id: number; nom: string; lignes_lues: number; lignes_valides: number; nb_rejets: number };
type MonitoringQualite = {
  qualite_par_source: QualityBySource[];
  volumes_par_source: VolumesBySource[];
};

export function SuperAdminMonitoringPage() {
  const etl = useQuery({
    queryKey: ["/api/super-admin/monitoring/etl"],
    queryFn: () => apiRequest<MonitoringEtl>("/api/super-admin/monitoring/etl")
  });
  const qualite = useQuery({
    queryKey: ["/api/super-admin/monitoring/qualite"],
    queryFn: () => apiRequest<MonitoringQualite>("/api/super-admin/monitoring/qualite")
  });

  if (etl.isLoading || qualite.isLoading) return <LoadingState />;
  if (etl.isError) return <ErrorState message={etl.error.message} onRetry={() => etl.refetch()} />;
  if (qualite.isError) return <ErrorState message={qualite.error.message} onRetry={() => qualite.refetch()} />;

  const failed = etl.data?.executions_echec || [];
  const blocked = etl.data?.lots_bloques || [];
  const volumes = qualite.data?.volumes_par_source || [];

  const rejectRate = volumes.map((row) => ({
    nom: row.nom,
    taux_rejet: row.lignes_lues ? (row.nb_rejets / row.lignes_lues) * 100 : 0
  }));

  const failedColumns: Column<FailedExecution>[] = [
    {
      key: "id",
      header: "ID",
      align: "right",
      render: (row) => (
        <Link className="row-link" href={`/admin/etl/executions/${row.execution_id}`}>{row.execution_id}</Link>
      )
    },
    { key: "statut", header: "Statut", render: (row) => <StatusBadge value={row.statut} /> },
    { key: "qualite", header: "Qualite", render: (row) => formatNumber(row.taux_qualite, " %"), align: "right" },
    { key: "rejets", header: "Rejets", render: (row) => formatNumber(row.nb_rejets), align: "right" },
    { key: "termine", header: "Termine le", render: (row) => formatDate(row.termine_le) },
    { key: "msg", header: "Message", render: (row) => row.message || "N/A" }
  ];

  const blockedColumns: Column<BlockedLot>[] = [
    {
      key: "id",
      header: "ID",
      align: "right",
      render: (row) => (
        <Link className="row-link" href={`/admin/etl/lots/${row.lot_id}`}>{row.lot_id}</Link>
      )
    },
    { key: "nom", header: "Nom lot", render: (row) => row.nom_lot || "N/A" },
    { key: "statut", header: "Statut", render: (row) => <StatusBadge value={row.statut} /> },
    { key: "bloquants", header: "Bloquants", render: (row) => formatNumber(row.nb_bloquants), align: "right" },
    { key: "cree", header: "Cree le", render: (row) => formatDate(row.cree_le) }
  ];

  return (
    <Page title="Monitoring" eyebrow="Super administration">
      <section className="page-section">
        <h2>Executions en echec</h2>
        {failed.length === 0 ? <p className="muted">Aucune execution en echec.</p> : (
          <DataTable rows={failed} columns={failedColumns} getRowKey={(row) => row.execution_id} />
        )}
      </section>

      <section className="page-section">
        <h2>Lots bloques</h2>
        {blocked.length === 0 ? <p className="muted">Aucun lot bloque.</p> : (
          <DataTable rows={blocked} columns={blockedColumns} getRowKey={(row) => row.lot_id} />
        )}
      </section>

      <ChartCard title="Taux de rejet par source (%)">
        <BarSeries
          data={rejectRate}
          xKey="nom"
          series={[{ key: "taux_rejet", label: "Taux de rejet (%)", color: "#dc2626" }]}
        />
      </ChartCard>
    </Page>
  );
}
