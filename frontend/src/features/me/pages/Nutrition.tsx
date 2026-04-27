"use client";

import Link from "next/link";
import { StatusBadge } from "@/src/components/ui/badge";
import type { Column } from "@/src/components/ui/data-table";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { formatDate, formatNumber } from "@/src/lib/format";
import type { Plat } from "@/src/types/domain";
import { ListPage } from "./_shared";

export function NutritionPlatsPage() {
  const query = usePagedApi<Plat>("/api/me/plats");
  const rows = query.data?.data || [];
  const columns: Column<Plat>[] = [
    {
      key: "nom",
      header: "Plat",
      render: (row) => (
        <Link className="row-link" href={`/me/nutrition/plats/${row.plat_id}`}>
          {row.nom_plat || `Plat #${row.plat_id}`}
        </Link>
      )
    },
    { key: "repas", header: "Repas", render: (row) => row.type_repas || "N/A" },
    { key: "consomme", header: "Consomme le", render: (row) => formatDate(row.consomme_le) },
    { key: "kcal", header: "Calories totales", render: (row) => formatNumber(row.calories_totales_kcal, " kcal"), align: "right" },
    { key: "lignes", header: "Somme lignes", render: (row) => formatNumber(row.somme_lignes_kcal, " kcal"), align: "right" },
    {
      key: "coherence",
      header: "Coherence",
      render: (row) => <StatusBadge value={row.coherence_calories === false ? "INCOHERENT" : "OK"} />
    }
  ];
  return (
    <ListPage
      title="Plats"
      eyebrow="Nutrition"
      query={query}
      rows={rows}
      columns={columns}
      getRowKey={(row) => row.plat_id}
    />
  );
}
