"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { StatusBadge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import type { Column } from "@/src/components/ui/data-table";
import { Field, Input, Textarea } from "@/src/components/ui/forms";
import { Modal } from "@/src/components/ui/modal";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import type { SourceDonnees } from "@/src/types/domain";
import { CrudList, DeleteDialog, Page, normalizeForm } from "@/src/features/admin/pages/_shared";

const schema = z.object({
  nom: z.string().min(1),
  description: z.string().optional(),
  type_source: z.string().optional(),
  format_source: z.string().optional()
});
type Form = z.infer<typeof schema>;

export function SuperAdminSourcesPage() {
  const query = usePagedApi<SourceDonnees>("/api/sources-donnees");
  const rows = query.data?.data || [];
  const [editing, setEditing] = useState<SourceDonnees | null>(null);
  const [deleting, setDeleting] = useState<SourceDonnees | null>(null);

  const columns: Column<SourceDonnees>[] = [
    { key: "id", header: "ID", render: (row) => row.source_id, align: "right" },
    { key: "nom", header: "Nom", render: (row) => row.nom },
    { key: "type", header: "Type", render: (row) => row.type_source || "N/A" },
    { key: "format", header: "Format", render: (row) => row.format_source || "N/A" },
    { key: "desc", header: "Description", render: (row) => row.description || "N/A" },
    { key: "actif", header: "Actif", render: (row) => <StatusBadge value={row.actif ? "ACTIF" : "INACTIF"} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <div className="row-actions">
          <Button variant="secondary" onClick={() => setEditing(row)}>Editer</Button>
          <Button variant="danger" onClick={() => setDeleting(row)}>Supprimer</Button>
        </div>
      )
    }
  ];

  return (
    <Page title="Sources de donnees" eyebrow="Super administration">
      <CrudList query={query} rows={rows} columns={columns} getRowKey={(row) => row.source_id} />
      <SourceModal source={editing} onClose={() => setEditing(null)} />
      <DeleteDialog
        path="/api/sources-donnees"
        id={deleting?.source_id}
        label={deleting?.nom}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
      />
    </Page>
  );
}

function SourceModal({ source, onClose }: { source: SourceDonnees | null; onClose: () => void }) {
  const client = useQueryClient();
  const isNew = source && !source.source_id;
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    values: {
      nom: source?.nom || "",
      description: source?.description || "",
      type_source: source?.type_source || "",
      format_source: source?.format_source || ""
    }
  });
  const mutation = useMutation({
    mutationFn: (values: Form) =>
      apiRequest(`/api/sources-donnees${isNew ? "" : `/${source?.source_id}`}`, {
        method: isNew ? "POST" : "PATCH",
        body: normalizeForm(values)
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/sources-donnees"] });
      onClose();
    }
  });
  return (
    <Modal title={isNew ? "Creer une source" : "Modifier source"} open={Boolean(source)} onClose={onClose}>
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Nom"><Input {...form.register("nom")} /></Field>
        <Field label="Type"><Input {...form.register("type_source")} placeholder="ex: API, fichier, BDD" /></Field>
        <Field label="Format"><Input {...form.register("format_source")} placeholder="ex: csv, json" /></Field>
        <Field label="Description"><Textarea rows={3} {...form.register("description")} /></Field>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        <div className="form-actions">
          <Button variant="secondary" type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={mutation.isPending}>Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
}
