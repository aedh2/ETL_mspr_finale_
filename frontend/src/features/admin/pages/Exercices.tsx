"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import type { Column } from "@/src/components/ui/data-table";
import { Field, Input } from "@/src/components/ui/forms";
import { Modal } from "@/src/components/ui/modal";
import { useDebouncedValue } from "@/src/hooks/use-debounced-value";
import { usePagedApi } from "@/src/hooks/use-paged-api";
import { apiRequest } from "@/src/lib/api";
import type { Exercice } from "@/src/types/domain";
import { CrudList, Page, normalizeForm } from "./_shared";

const schema = z.object({
  nom: z.string().min(1),
  body_part_principale: z.string().optional(),
  muscle_cible_principal: z.string().optional(),
  equipement_principal: z.string().optional(),
  external_id: z.string().optional(),
  gif_180_path: z.string().optional(),
  gif_360_path: z.string().optional(),
  gif_720_path: z.string().optional(),
  gif_1080_path: z.string().optional()
});
type Form = z.infer<typeof schema>;

export function AdminExercicesPage() {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 300);
  const query = usePagedApi<Exercice>("/api/exercices", debounced ? { q: debounced } : {});
  const rows = query.data?.data || [];
  const [editing, setEditing] = useState<Exercice | null>(null);

  useEffect(() => {
    query.setPage(1);
  }, [debounced]);

  const columns: Column<Exercice>[] = [
    { key: "id", header: "ID", render: (row) => row.exercice_id, align: "right" },
    { key: "nom", header: "Nom", render: (row) => row.nom },
    { key: "body", header: "Body part", render: (row) => row.body_part_principale || "N/A" },
    { key: "muscle", header: "Muscle cible", render: (row) => row.muscle_cible_principal || "N/A" },
    { key: "equip", header: "Equipement", render: (row) => row.equipement_principal || "N/A" },
    {
      key: "actions",
      header: "",
      align: "right",
      render: (row) => (
        <Button variant="secondary" onClick={() => setEditing(row)}>Editer</Button>
      )
    }
  ];

  return (
    <Page
      title="Catalogue exercices"
      eyebrow="Referentiels admin"
      actions={<Button onClick={() => setEditing({} as Exercice)}><Plus size={16} /> Creer</Button>}
    >
      <div className="filter-bar">
        <Input placeholder="Rechercher..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>
      <CrudList query={query} rows={rows} columns={columns} getRowKey={(row) => row.exercice_id} />
      <ExerciceModal exercice={editing} onClose={() => setEditing(null)} />
    </Page>
  );
}

function ExerciceModal({ exercice, onClose }: { exercice: Exercice | null; onClose: () => void }) {
  const client = useQueryClient();
  const isNew = exercice && !exercice.exercice_id;
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    values: {
      nom: exercice?.nom || "",
      body_part_principale: exercice?.body_part_principale || "",
      muscle_cible_principal: exercice?.muscle_cible_principal || "",
      equipement_principal: exercice?.equipement_principal || "",
      external_id: exercice?.external_id || "",
      gif_180_path: exercice?.gif_180_path || "",
      gif_360_path: exercice?.gif_360_path || "",
      gif_720_path: exercice?.gif_720_path || "",
      gif_1080_path: exercice?.gif_1080_path || ""
    }
  });
  const mutation = useMutation({
    mutationFn: (values: Form) =>
      apiRequest(`/api/exercices${isNew ? "" : `/${exercice?.exercice_id}`}`, {
        method: isNew ? "POST" : "PATCH",
        body: normalizeForm(values)
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/exercices"] });
      onClose();
    }
  });
  return (
    <Modal title={isNew ? "Creer un exercice" : "Modifier exercice"} open={Boolean(exercice)} onClose={onClose}>
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Nom"><Input {...form.register("nom")} /></Field>
        <Field label="Body part principal"><Input {...form.register("body_part_principale")} /></Field>
        <Field label="Muscle cible"><Input {...form.register("muscle_cible_principal")} /></Field>
        <Field label="Equipement"><Input {...form.register("equipement_principal")} /></Field>
        <Field label="External ID"><Input {...form.register("external_id")} /></Field>
        <Field label="GIF 180 path"><Input {...form.register("gif_180_path")} /></Field>
        <Field label="GIF 360 path"><Input {...form.register("gif_360_path")} /></Field>
        <Field label="GIF 720 path"><Input {...form.register("gif_720_path")} /></Field>
        <Field label="GIF 1080 path"><Input {...form.register("gif_1080_path")} /></Field>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        <div className="form-actions">
          <Button variant="secondary" type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={mutation.isPending}>Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
}
