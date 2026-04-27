"use client";

import { Download } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { useExport, type ExportDataset } from "@/src/hooks/use-export";
import { Page } from "./_shared";

const DATASETS: { key: ExportDataset; label: string; description: string }[] = [
  { key: "utilisateurs", label: "Utilisateurs", description: "Comptes, roles, organisations" },
  { key: "biometrie", label: "Biometrie", description: "Mesures biometriques" },
  { key: "sommeil", label: "Sommeil & sante", description: "Sommeil, stress, activite" },
  { key: "sport", label: "Sport", description: "Seances + exercices realises" },
  { key: "nutrition", label: "Journal alimentaire", description: "Lignes du journal" },
  { key: "plats", label: "Plats", description: "Plats consommes" },
  { key: "qualite", label: "Controles qualite", description: "Controles & decisions" },
  { key: "executions", label: "Executions ETL", description: "Historique executions" },
  { key: "lots", label: "Lots ETL", description: "Lots de donnees" }
];

export function ExportsPage() {
  const exporter = useExport();
  const pendingDataset = exporter.isPending ? (exporter.variables as ExportDataset | undefined) : undefined;

  return (
    <Page title="Exports" eyebrow="Administration">
      <p className="muted">
        Format CSV (UTF-8). Le telechargement demarre automatiquement.
      </p>
      <div className="export-grid">
        {DATASETS.map((dataset) => {
          const busy = pendingDataset === dataset.key;
          return (
            <article key={dataset.key} className="export-card">
              <div>
                <h3>{dataset.label}</h3>
                <p>{dataset.description}</p>
              </div>
              <Button onClick={() => exporter.mutate(dataset.key)} disabled={exporter.isPending}>
                <Download size={16} />
                {busy ? "En cours..." : "Telecharger CSV"}
              </Button>
            </article>
          );
        })}
      </div>
      {exporter.isError ? <div className="form-error">{exporter.error.message}</div> : null}
    </Page>
  );
}
