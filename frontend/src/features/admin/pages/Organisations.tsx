"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/src/components/ui/button";
import type { Column } from "@/src/components/ui/data-table";
import { Field, Input, Textarea } from "@/src/components/ui/forms";
import { Modal } from "@/src/components/ui/modal";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import { formatDate } from "@/src/lib/format";
import type { Organisation } from "@/src/types/domain";
import { CrudList, DeleteDialog, Page, RowActions, normalizeForm } from "./_shared";

const orgSchema = z.object({
  nom: z.string().min(1),
  adresse: z.string().optional(),
  image_path: z.string().optional()
});
type OrgForm = z.infer<typeof orgSchema>;

export function OrganisationsPage() {
  const query = usePagedApi<Organisation>("/api/organisations");
  const [editing, setEditing] = useState<Organisation | null>(null);
  const [deleting, setDeleting] = useState<Organisation | null>(null);
  const columns: Column<Organisation>[] = [
    { key: "id", header: "ID", render: (row) => row.organisation_id, align: "right" },
    {
      key: "image",
      header: "",
      render: (row) =>
        row.image_url || row.image_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={row.image_url || row.image_path || ""}
            alt={row.nom}
            style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: "1px solid var(--rule)" }}
          />
        ) : (
          <div style={{ width: 56, height: 56, borderRadius: 8, background: "var(--surface-2)" }} />
        )
    },
    { key: "nom", header: "Nom", render: (row) => row.nom },
    { key: "adresse", header: "Adresse", render: (row) => row.adresse || "N/A" },
    { key: "created", header: "Creation", render: (row) => formatDate(row.cree_le) },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => <RowActions onEdit={() => setEditing(row)} onDelete={() => setDeleting(row)} />
    }
  ];
  return (
    <Page
      title="Organisations"
      eyebrow="Super administration"
      actions={
        <Button onClick={() => setEditing({} as Organisation)}>
          <Building2 size={16} />
          Creer
        </Button>
      }
    >
      <CrudList query={query} rows={query.data?.data || []} columns={columns} getRowKey={(row) => row.organisation_id} />
      <OrganisationModal organisation={editing} onClose={() => setEditing(null)} />
      <DeleteDialog
        path="/api/organisations"
        id={deleting?.organisation_id}
        label={deleting?.nom}
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
      />
    </Page>
  );
}

function OrganisationModal({ organisation, onClose }: { organisation: Organisation | null; onClose: () => void }) {
  const client = useQueryClient();
  const isNew = organisation && !organisation.organisation_id;
  const form = useForm<OrgForm>({
    resolver: zodResolver(orgSchema),
    values: {
      nom: organisation?.nom || "",
      adresse: organisation?.adresse || "",
      image_path: organisation?.image_path || ""
    }
  });
  const mutation = useMutation({
    mutationFn: (values: OrgForm) =>
      apiRequest(`/api/organisations${isNew ? "" : `/${organisation?.organisation_id}`}`, {
        method: isNew ? "POST" : "PATCH",
        body: normalizeForm(values)
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/organisations"] });
      onClose();
    }
  });
  return (
    <Modal title={isNew ? "Creer une organisation" : "Modifier organisation"} open={Boolean(organisation)} onClose={onClose}>
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Nom"><Input {...form.register("nom")} /></Field>
        <Field label="Adresse"><Textarea rows={3} {...form.register("adresse")} /></Field>
        <Field label="Image path"><Input {...form.register("image_path")} /></Field>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        <div className="form-actions">
          <Button variant="secondary" type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={mutation.isPending}>Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
}
