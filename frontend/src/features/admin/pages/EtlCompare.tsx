"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StatusBadge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { ChartCard } from "@/src/components/ui/cards";
import { DataTable, type Column } from "@/src/components/ui/data-table";
import { Field, Input } from "@/src/components/ui/forms";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { apiRequest } from "@/src/lib/api";
import type { ControleQualite } from "@/src/types/domain";
import { Page } from "./_shared";

type CompareRow = {
  lot_id: number;
  entite: string;
  ref_externe: string;
  raw?: { enregistrement_id: number; payload_json?: string | null; cree_le?: string | null } | null;
  staging?: {
    stg_id: number;
    source_payload_json?: string | null;
    payload_normalise_json?: string | null;
    est_parseable?: boolean | null;
    statut_validation?: string | null;
    code_rejet_potentiel?: string | null;
  } | null;
  controles: Array<
    ControleQualite & {
      regle?: {
        regle_id: number;
        code_regle: string;
        type_regle?: string | null;
        severite?: string | null;
        description?: string | null;
      } | null;
    }
  >;
};

function pretty(value?: string | null) {
  if (!value) return "";
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

export function EtlComparePage() {
  const [lotId, setLotId] = useState("");
  const [entite, setEntite] = useState("");
  const [ref, setRef] = useState("");
  const [submitted, setSubmitted] = useState<{ lotId: string; entite: string; ref: string } | null>(null);

  const query = useQuery({
    enabled: Boolean(submitted?.lotId && submitted?.entite && submitted?.ref),
    queryKey: ["/api/admin/etl/compare", submitted],
    queryFn: () =>
      apiRequest<CompareRow>("/api/admin/etl/compare", {
        query: {
          lot_id: submitted!.lotId,
          entite: submitted!.entite,
          ref_externe: submitted!.ref
        }
      })
  });

  const data = query.data;
  const controlColumns: Column<CompareRow["controles"][number]>[] = [
    { key: "id", header: "ID", render: (row) => row.controle_id, align: "right" },
    { key: "regle", header: "Regle", render: (row) => row.regle?.code_regle || row.code_controle || "—" },
    { key: "champ", header: "Champ", render: (row) => row.nom_champ || "—" },
    { key: "niveau", header: "Niveau", render: (row) => <StatusBadge value={row.niveau} /> },
    { key: "decision", header: "Decision", render: (row) => row.decision_finale || "—" },
    { key: "obs", header: "Valeur observee", render: (row) => row.valeur_observee || "—" },
    { key: "corr", header: "Valeur corrigee", render: (row) => row.valeur_corrigee || "—" }
  ];

  return (
    <Page title="Avant / Apres ETL" eyebrow="Demonstration ETL">
      <ChartCard title="Selection">
        <form
          className="filter-bar"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitted({ lotId, entite, ref });
          }}
        >
          <Field label="Lot ID"><Input type="number" value={lotId} onChange={(event) => setLotId(event.target.value)} /></Field>
          <Field label="Entite"><Input value={entite} onChange={(event) => setEntite(event.target.value)} /></Field>
          <Field label="Ref externe"><Input value={ref} onChange={(event) => setRef(event.target.value)} /></Field>
          <Button type="submit" disabled={!lotId || !entite || !ref}>Comparer</Button>
        </form>
      </ChartCard>

      {query.isLoading ? <LoadingState label="Chargement de la comparaison..." /> : null}
      {query.isError ? <ErrorState message={query.error.message} onRetry={() => query.refetch()} /> : null}

      {data ? (
        <>
          <div className="compare-grid">
            <ChartCard title="Donnee brute (raw)">
              {data.raw ? (
                <pre className="json-pre">{pretty(data.raw.payload_json)}</pre>
              ) : (
                <div className="muted">Aucune donnee brute trouvee.</div>
              )}
            </ChartCard>
            <ChartCard title="Staging normalise">
              {data.staging ? (
                <>
                  <div className="muted" style={{ marginBottom: 8 }}>
                    Parseable : <StatusBadge value={data.staging.est_parseable === false ? "KO" : "OK"} />
                    {" · "}Validation : {data.staging.statut_validation || "—"}
                    {data.staging.code_rejet_potentiel ? ` · Code rejet : ${data.staging.code_rejet_potentiel}` : ""}
                  </div>
                  <pre className="json-pre">{pretty(data.staging.payload_normalise_json)}</pre>
                </>
              ) : (
                <div className="muted">Aucune ligne staging trouvee.</div>
              )}
            </ChartCard>
            <ChartCard title="Decision qualite">
              {data.controles.length === 0 ? (
                <div className="muted">Aucun controle declenche.</div>
              ) : (
                <DataTable
                  rows={data.controles}
                  columns={controlColumns}
                  getRowKey={(row) => row.controle_id}
                />
              )}
            </ChartCard>
          </div>
        </>
      ) : null}
    </Page>
  );
}
