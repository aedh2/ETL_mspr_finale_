"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/src/components/ui/button";
import { ChartCard } from "@/src/components/ui/cards";
import { Field, Input, Select } from "@/src/components/ui/forms";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { apiRequest } from "@/src/lib/api";
import type { User } from "@/src/types/domain";
import { Page } from "./_shared";

const profileSchema = z.object({
  prenom: z.string().max(120).optional().or(z.literal("")),
  nom: z.string().max(120).optional().or(z.literal("")),
  nom_utilisateur: z.string().min(1).max(80),
  taille_cm: z.coerce.number().min(50).max(260).optional().or(z.literal("")),
  genre: z.string().max(20).optional().or(z.literal("")),
  date_naissance: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD").optional().or(z.literal(""))
});
type ProfileForm = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    ancien_mot_de_passe: z.string().min(1, "Requis"),
    nouveau_mot_de_passe: z.string().min(8, "8 caracteres minimum"),
    confirmation: z.string().min(8)
  })
  .refine((data) => data.nouveau_mot_de_passe === data.confirmation, {
    path: ["confirmation"],
    message: "Les mots de passe ne correspondent pas"
  });
type PasswordForm = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const profile = useQuery({
    queryKey: ["/api/me/profile"],
    queryFn: () => apiRequest<User>("/api/me/profile")
  });

  if (profile.isLoading) return <LoadingState />;
  if (profile.isError) return <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />;
  const user = profile.data!;

  return (
    <Page title="Profil" eyebrow="Mon compte">
      <div className="chart-grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)" }}>
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </Page>
  );
}

function ProfileForm({ user }: { user: User }) {
  const client = useQueryClient();
  const [success, setSuccess] = useState(false);
  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: {
      prenom: user.prenom || "",
      nom: user.nom || "",
      nom_utilisateur: user.nom_utilisateur,
      taille_cm: (user.taille_cm ?? "") as number | "",
      genre: user.genre || "",
      date_naissance: user.date_naissance ? user.date_naissance.slice(0, 10) : ""
    }
  });
  const mutation = useMutation({
    mutationFn: (values: ProfileForm) => {
      const body: Record<string, unknown> = {};
      Object.entries(values).forEach(([key, value]) => {
        if (value !== "" && value !== undefined && value !== null) body[key] = value;
      });
      return apiRequest("/api/me/profile", { method: "PUT", body });
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/me/profile"] });
      client.invalidateQueries({ queryKey: ["me-dashboard"] });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    }
  });

  return (
    <ChartCard title="Informations personnelles">
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Identifiant" error={form.formState.errors.nom_utilisateur?.message}>
          <Input {...form.register("nom_utilisateur")} />
        </Field>
        <Field label="Prenom"><Input {...form.register("prenom")} /></Field>
        <Field label="Nom"><Input {...form.register("nom")} /></Field>
        <Field label="Date de naissance" error={form.formState.errors.date_naissance?.message}>
          <Input type="date" {...form.register("date_naissance")} />
        </Field>
        <Field label="Genre">
          <Select {...form.register("genre")}>
            <option value="">Non precise</option>
            <option value="HOMME">Homme</option>
            <option value="FEMME">Femme</option>
            <option value="AUTRE">Autre</option>
          </Select>
        </Field>
        <Field label="Taille (cm)" error={form.formState.errors.taille_cm?.message}>
          <Input type="number" step="0.1" {...form.register("taille_cm")} />
        </Field>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        {success ? <div className="muted">Profil mis a jour.</div> : null}
        <div className="form-actions">
          <Button type="submit" disabled={mutation.isPending || !form.formState.isDirty}>
            {mutation.isPending ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </form>
    </ChartCard>
  );
}

function PasswordForm() {
  const [success, setSuccess] = useState(false);
  const form = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { ancien_mot_de_passe: "", nouveau_mot_de_passe: "", confirmation: "" }
  });
  const mutation = useMutation({
    mutationFn: (values: PasswordForm) =>
      apiRequest("/api/me/password", {
        method: "PUT",
        body: {
          ancien_mot_de_passe: values.ancien_mot_de_passe,
          nouveau_mot_de_passe: values.nouveau_mot_de_passe
        }
      }),
    onSuccess: () => {
      form.reset({ ancien_mot_de_passe: "", nouveau_mot_de_passe: "", confirmation: "" });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    }
  });

  return (
    <ChartCard title="Mot de passe">
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <Field label="Mot de passe actuel" error={form.formState.errors.ancien_mot_de_passe?.message}>
          <Input type="password" autoComplete="current-password" {...form.register("ancien_mot_de_passe")} />
        </Field>
        <Field label="Nouveau mot de passe" error={form.formState.errors.nouveau_mot_de_passe?.message}>
          <Input type="password" autoComplete="new-password" {...form.register("nouveau_mot_de_passe")} />
        </Field>
        <Field label="Confirmation" error={form.formState.errors.confirmation?.message}>
          <Input type="password" autoComplete="new-password" {...form.register("confirmation")} />
        </Field>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        {success ? <div className="muted">Mot de passe mis a jour.</div> : null}
        <div className="form-actions">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Mise a jour..." : "Mettre a jour"}
          </Button>
        </div>
      </form>
    </ChartCard>
  );
}
