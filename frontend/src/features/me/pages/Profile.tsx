"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Lock, Mail, Save, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/src/components/ui/button";
import { ChartCard } from "@/src/components/ui/cards";
import { Field, Input, Select } from "@/src/components/ui/forms";
import { Modal } from "@/src/components/ui/modal";
import { ErrorState, LoadingState } from "@/src/components/ui/states";
import { apiRequest } from "@/src/lib/api";
import { cleanPayload, UTILISATEUR_FIELDS } from "@/src/lib/payload";
import type { User } from "@/src/types/domain";
import { Page } from "./_shared";

const profileSchema = z.object({
  prenom: z.string().max(120).optional().or(z.literal("")),
  nom: z.string().max(120).optional().or(z.literal("")),
  nom_utilisateur: z.string().min(1).max(80),
  email: z.string().email().optional().or(z.literal("")),
  taille_cm: z.coerce.number().min(50).max(260).optional().or(z.literal("")),
  genre: z.string().max(20).optional().or(z.literal("")),
  date_naissance: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD").optional().or(z.literal(""))
});
type ProfileFormValues = z.infer<typeof profileSchema>;

const passwordSchema = z.object({
  ancien_mot_de_passe: z.string().min(1, "Requis"),
  nouveau_mot_de_passe: z.string().min(8, "8 caracteres minimum"),
  confirmation: z.string().min(8, "Confirmation requise")
}).refine((data) => data.nouveau_mot_de_passe === data.confirmation, {
  path: ["confirmation"],
  message: "Les mots de passe ne correspondent pas"
});
type PasswordFormValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const [passwordOpen, setPasswordOpen] = useState(false);
  const profile = useQuery({
    queryKey: ["/api/me/profile"],
    queryFn: () => apiRequest<User>("/api/me/profile")
  });
  const user = profile.data;
  const initials = `${user?.prenom?.[0] || user?.nom_utilisateur?.[0] || "U"}${user?.nom?.[0] || ""}`.toUpperCase();

  if (profile.isLoading) return <LoadingState />;
  if (profile.isError) return <ErrorState message={profile.error.message} onRetry={() => profile.refetch()} />;
  if (!user) return <ErrorState message="Profil indisponible." onRetry={() => profile.refetch()} />;

  return (
    <Page title="Profil" eyebrow="Mon compte">
      <div className="profile-layout">
        <ChartCard title="Carte profil">
          <div className="profile-summary">
            <div className="profile-avatar">
              {user.photo_profil_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.photo_profil_url} alt={user.nom_utilisateur} className="profile-avatar-image" />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div className="profile-identity">
              <h3>{[user.prenom, user.nom].filter(Boolean).join(" ") || user.nom_utilisateur}</h3>
              <p className="muted">@{user.nom_utilisateur}</p>
              <div className="profile-badges">
                <span><Mail size={14} /> {user.email || "Email non renseigne"}</span>
                <span><UserRound size={14} /> {user.role}</span>
                <span><Building2 size={14} /> {user.organisation_nom || "Organisation non renseignee"}</span>
              </div>
            </div>
            <div className="profile-side-actions">
              <Button variant="secondary" onClick={() => setPasswordOpen(true)}>
                <Lock size={16} /> Modifier le mot de passe
              </Button>
            </div>
          </div>
        </ChartCard>

        <ProfileForm user={user} />
      </div>

      <PasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </Page>
  );
}

function ProfileForm({ user }: { user: User }) {
  const client = useQueryClient();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    values: {
      prenom: user.prenom || "",
      nom: user.nom || "",
      nom_utilisateur: user.nom_utilisateur,
      email: user.email || "",
      taille_cm: (user.taille_cm ?? "") as number | "",
      genre: user.genre || "",
      date_naissance: user.date_naissance ? user.date_naissance.slice(0, 10) : ""
    }
  });
  const mutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      apiRequest("/api/me/profile", {
        method: "PUT",
        body: cleanPayload(values, UTILISATEUR_FIELDS)
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["/api/me/profile"] });
      client.invalidateQueries({ queryKey: ["me-dashboard"] });
    }
  });

  return (
    <ChartCard title="Informations personnelles">
      <form className="form-stack" onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
        <div className="profile-form-grid">
          <Field label="Nom d'utilisateur" error={form.formState.errors.nom_utilisateur?.message}>
            <Input {...form.register("nom_utilisateur")} />
          </Field>
          <Field label="Email" error={form.formState.errors.email?.message}>
            <Input type="email" {...form.register("email")} />
          </Field>
          <Field label="Prenom">
            <Input {...form.register("prenom")} />
          </Field>
          <Field label="Nom">
            <Input {...form.register("nom")} />
          </Field>
          <Field label="Organisation">
            <Input value={user.organisation_nom || "Non renseignee"} readOnly />
          </Field>
          <Field label="Role">
            <Input value={user.role} readOnly />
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
          <Field label="Date de naissance" error={form.formState.errors.date_naissance?.message}>
            <Input type="date" {...form.register("date_naissance")} />
          </Field>
          <Field label="Statut">
            <Input value={user.statut} readOnly />
          </Field>
        </div>
        {mutation.isError ? <div className="form-error">{mutation.error.message}</div> : null}
        {mutation.isSuccess ? <div className="muted">Profil mis a jour.</div> : null}
        <div className="form-actions">
          <Button type="submit" disabled={mutation.isPending || !form.formState.isDirty}>
            <Save size={16} />
            {mutation.isPending ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      </form>
    </ChartCard>
  );
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { ancien_mot_de_passe: "", nouveau_mot_de_passe: "", confirmation: "" }
  });
  const mutation = useMutation({
    mutationFn: (values: PasswordFormValues) =>
      apiRequest("/api/me/password", {
        method: "PUT",
        body: {
          ancien_mot_de_passe: values.ancien_mot_de_passe,
          nouveau_mot_de_passe: values.nouveau_mot_de_passe
        }
      }),
    onSuccess: () => {
      form.reset();
      onClose();
    }
  });

  return (
    <Modal title="Modifier le mot de passe" open={open} onClose={onClose}>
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
        <div className="form-actions">
          <Button variant="secondary" type="button" onClick={onClose}>Annuler</Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Mise a jour..." : "Mettre a jour"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
