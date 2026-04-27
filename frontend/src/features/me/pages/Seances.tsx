"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Activity, Flame, Plus } from "lucide-react";
import { BarSeries } from "@/src/components/charts/BarSeries";
import { LineSeries } from "@/src/components/charts/LineSeries";
import { Button } from "@/src/components/ui/button";
import { ChartCard, MetricCard } from "@/src/components/ui/cards";
import type { Column } from "@/src/components/ui/data-table";
import { Input, Select } from "@/src/components/ui/forms";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { compactDate, formatDate, formatNumber } from "@/src/lib/format";
import type { Seance } from "@/src/types/domain";
import { AddEntryModal, ListPage } from "./_shared";

type SeanceChartPoint = { bucket: string; value?: number | null; count?: number };
type SeancesChart = { points: SeanceChartPoint[]; granularity?: string };

export function SeancesPage() {
  const [type, setType] = useState("");
  const [minKcal, setMinKcal] = useState("");
  const [adding, setAdding] = useState(false);
  const query = usePagedApi<Seance>("/api/me/seances");

  const charts = useQuery({
    queryKey: ["/api/me/seances/charts", "week"],
    queryFn: () =>
      apiRequest<SeancesChart>("/api/me/seances/charts", { query: { granularity: "week" } })
  });
  const caloriesChart = useQuery({
    queryKey: ["/api/me/seances/charts", "calories", "day"],
    queryFn: () =>
      apiRequest<SeancesChart>("/api/me/seances/charts", {
        query: { granularity: "day", metric: "calories_brulees_total" }
      })
  });

  const allRows = query.data?.data || [];
  const rows = useMemo(
    () =>
      allRows.filter((row) => {
        if (type && (row.type_entrainement || "") !== type) return false;
        if (minKcal && (row.calories_brulees_total ?? 0) < Number(minKcal)) return false;
        return true;
      }),
    [allRows, type, minKcal]
  );
  const types = useMemo(
    () =>
      Array.from(
        new Set(allRows.map((row) => row.type_entrainement).filter((t): t is string => Boolean(t)))
      ).sort(),
    [allRows]
  );

  const columns: Column<Seance>[] = [
    {
      key: "date",
      header: "Date",
      render: (row) => (
        <Link className="row-link" href={`/me/seances/${row.seance_id}`}>
          {formatDate(row.date_seance)}
        </Link>
      )
    },
    { key: "type", header: "Type", render: (row) => row.type_entrainement || "N/A" },
    { key: "duree", header: "Duree", render: (row) => formatNumber(row.duree_seance_min, " min"), align: "right" },
    { key: "calories", header: "Calories", render: (row) => formatNumber(row.calories_brulees_total, " kcal"), align: "right" },
    { key: "niveau", header: "Niveau", render: (row) => row.niveau_experience || "N/A" }
  ];

  const totalDuree = rows.reduce((sum, row) => sum + (row.duree_seance_min || 0), 0);
  const totalKcal = rows.reduce((sum, row) => sum + (row.calories_brulees_total || 0), 0);

  const summary = (
    <div className="metric-grid compact">
      <MetricCard label="Duree page courante" value={formatNumber(totalDuree, " min")} icon={Activity} />
      <MetricCard label="Calories page courante" value={formatNumber(totalKcal, " kcal")} icon={Flame} />
    </div>
  );

  const sessionsPerWeek = (charts.data?.points || []).map((p) => ({
    label: compactDate(p.bucket),
    nb: p.count ?? 0
  }));
  const burnedKcal = (caloriesChart.data?.points || []).map((p) => ({
    label: compactDate(p.bucket),
    kcal: p.value ?? 0
  }));

  const chartsBlock = (
    <div className="chart-grid">
      <ChartCard title="Seances par semaine">
        <BarSeries data={sessionsPerWeek} xKey="label" series={[{ key: "nb", label: "Seances", color: "#2563eb" }]} />
      </ChartCard>
      <ChartCard title="Calories brulees par jour">
        <LineSeries data={burnedKcal} xKey="label" series={[{ key: "kcal", label: "Calories", color: "#dc2626" }]} />
      </ChartCard>
    </div>
  );

  const filterBar = (
    <div className="filter-bar">
      <Select value={type} onChange={(event) => setType(event.target.value)}>
        <option value="">Tous les types</option>
        {types.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </Select>
      <Input
        type="number"
        min={0}
        placeholder="Calories minimum"
        value={minKcal}
        onChange={(event) => setMinKcal(event.target.value)}
      />
    </div>
  );

  return (
    <>
      <ListPage
        title="Historique des seances"
        eyebrow="Entrainement"
        query={query}
        rows={rows}
        columns={columns}
        getRowKey={(row) => row.seance_id}
        filterBar={filterBar}
        iconSummary={summary}
        chart={chartsBlock}
        actions={<Button onClick={() => setAdding(true)}><Plus size={16} /> Nouvelle seance</Button>}
      />
      <AddEntryModal
        open={adding}
        onClose={() => setAdding(false)}
        title="Nouvelle seance"
        path="/api/seances-entrainement"
        invalidateKey="/api/me/seances"
        initialValues={{ date_seance: new Date().toISOString().slice(0, 16) }}
        fields={[
          { name: "date_seance", label: "Date", type: "datetime-local", required: true },
          { name: "type_entrainement", label: "Type" },
          { name: "duree_seance_min", label: "Duree (min)", type: "number" },
          { name: "calories_brulees_total", label: "Calories", type: "number", step: "0.1" },
          { name: "frequence_entrainement_j_sem", label: "Freq. /sem", type: "number" },
          { name: "niveau_experience", label: "Niveau" },
          { name: "eau_l", label: "Eau (L)", type: "number", step: "0.1" }
        ]}
      />
    </>
  );
}
