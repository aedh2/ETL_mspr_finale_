"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { BarSeries } from "@/src/components/charts/BarSeries";
import { LineSeries } from "@/src/components/charts/LineSeries";
import { PieSeries } from "@/src/components/charts/PieSeries";
import { StatusBadge } from "@/src/components/ui/badge";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import type { Column } from "@/src/components/ui/data-table";
import { Input, Select } from "@/src/components/ui/forms";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { compactDate, formatNumber } from "@/src/lib/format";
import type { AdminQualityKpis, ControleQualite } from "@/src/types/domain";
import { CrudList, Page } from "./_shared";

function useChart<T>(path: string, params: Record<string, string>) {
  return useQuery({
    queryKey: [path, params],
    queryFn: () => apiRequest<T>(path, { query: params })
  });
}

export function QualitePage() {
  const [niveau, setNiveau] = useState("");
  const [decision, setDecision] = useState("");
  const [entite, setEntite] = useState("");

  const params = useMemo(() => {
    const p: Record<string, string> = {};
    if (niveau) p.niveau = niveau;
    if (decision) p.decision_finale = decision;
    if (entite) p.entite = entite;
    return p;
  }, [niveau, decision, entite]);

  const kpis = useChart<AdminQualityKpis>("/api/admin/qualite/kpis", params);
  const levels = useChart<{ niveau: string; nb: number }[]>("/api/admin/qualite/charts/levels", params);
  const decisions = useChart<{ decision_finale: string; nb: number }[]>("/api/admin/qualite/charts/decisions", params);
  const topRules = useChart<{ regle_id: number; code_regle: string; severite: string; nb: number }[]>(
    "/api/admin/qualite/charts/top-rules",
    params
  );
  const topFields = useChart<{ nom_champ: string; nb: number }[]>("/api/admin/qualite/charts/top-fields", params);
  const bySource = useChart<{ source_id: number; nom: string; nb: number }[]>("/api/admin/qualite/charts/by-source", params);
  const byLot = useChart<{ lot_id: number; nom_lot: string; nb: number }[]>("/api/admin/qualite/charts/by-lot", params);
  const timeline = useChart<{ bucket: string; nb: number }[]>("/api/admin/qualite/charts/timeline", {
    ...params,
    granularity: "day"
  });

  const list = usePagedApi<ControleQualite>("/api/admin/qualite/controles", params);
  const rows = list.data?.data || [];
  const columns: Column<ControleQualite>[] = [
    { key: "id", header: "ID", render: (row) => row.controle_id, align: "right" },
    { key: "entity", header: "Entite", render: (row) => row.entite },
    { key: "field", header: "Champ", render: (row) => row.nom_champ || "N/A" },
    { key: "level", header: "Niveau", render: (row) => <StatusBadge value={row.niveau} /> },
    { key: "blocking", header: "Bloquant", render: (row) => <StatusBadge value={row.est_bloquant} /> },
    { key: "decision", header: "Decision", render: (row) => row.decision_finale || "N/A" },
    { key: "desc", header: "Description", render: (row) => row.description || row.code_controle || "N/A" }
  ];

  const timelineData = (timeline.data || []).map((row) => ({ ...row, label: compactDate(row.bucket) }));

  return (
    <Page title="Controles qualite" eyebrow="Gouvernance">
      <div className="metric-grid">
        <MetricCard label="Total controles" value={formatNumber(kpis.data?.nb_total)} icon={ShieldCheck} />
        <MetricCard label="Bloquants" value={formatNumber(kpis.data?.nb_bloquants)} icon={ShieldAlert} />
        <MetricCard label="Rejets" value={formatNumber(kpis.data?.nb_rejets)} icon={ShieldX} />
        <MetricCard label="Ratio bloquants" value={formatNumber((kpis.data?.ratio_bloquants ?? 0) * 100, " %")} icon={ShieldAlert} />
        <MetricCard label="Ratio rejets" value={formatNumber((kpis.data?.ratio_rejets ?? 0) * 100, " %")} icon={ShieldX} />
        <MetricCard label="Entites distinctes" value={formatNumber(kpis.data?.nb_entites_distinctes)} icon={ShieldCheck} />
      </div>

      <div className="filter-bar">
        <Select value={niveau} onChange={(event) => setNiveau(event.target.value)}>
          <option value="">Niveau: tous</option>
          <option value="INFO">INFO</option>
          <option value="WARNING">WARNING</option>
          <option value="ERROR">ERROR</option>
          <option value="CRITICAL">CRITICAL</option>
        </Select>
        <Select value={decision} onChange={(event) => setDecision(event.target.value)}>
          <option value="">Decision: toutes</option>
          <option value="ACCEPT">ACCEPT</option>
          <option value="CORRIGE">CORRIGE</option>
          <option value="REJET">REJET</option>
        </Select>
        <Input placeholder="Entite" value={entite} onChange={(event) => setEntite(event.target.value)} />
      </div>

      <div className="chart-grid">
        <ChartCard title="Repartition par niveau">
          <PieSeries data={levels.data || []} dataKey="nb" nameKey="niveau" />
        </ChartCard>
        <ChartCard title="Repartition par decision">
          <PieSeries data={decisions.data || []} dataKey="nb" nameKey="decision_finale" />
        </ChartCard>
      </div>

      <div className="chart-grid">
        <ChartCard title="Top regles">
          <BarSeries data={topRules.data || []} xKey="code_regle" series={[{ key: "nb", label: "Occurrences", color: "#7c3aed" }]} />
        </ChartCard>
        <ChartCard title="Top champs">
          <BarSeries data={topFields.data || []} xKey="nom_champ" series={[{ key: "nb", label: "Occurrences", color: "#b54708" }]} />
        </ChartCard>
      </div>

      <div className="chart-grid">
        <ChartCard title="Par source">
          <BarSeries data={bySource.data || []} xKey="nom" series={[{ key: "nb", label: "Controles", color: "#0f766e" }]} />
        </ChartCard>
        <ChartCard title="Par lot">
          <BarSeries data={byLot.data || []} xKey="nom_lot" series={[{ key: "nb", label: "Controles", color: "#2563eb" }]} />
        </ChartCard>
      </div>

      <ChartCard title="Timeline (jour)">
        <LineSeries data={timelineData} xKey="label" series={[{ key: "nb", label: "Controles", color: "#dc2626" }]} />
      </ChartCard>

      <CrudList query={list} rows={rows} columns={columns} getRowKey={(row) => row.controle_id} />
    </Page>
  );
}
