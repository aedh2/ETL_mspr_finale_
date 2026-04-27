"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { HeartPulse } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/src/components/ui/button";
import { Field, Input } from "@/src/components/ui/forms";
import { destinationForRole, useAuth } from "@/src/features/auth/auth-provider";

const schema = z.object({
  identifiant: z.string().min(1, "Identifiant requis"),
  mot_de_passe: z.string().min(1, "Mot de passe requis")
});

type LoginForm = z.infer<typeof schema>;

export default function LoginPage() {
  const { login, status, user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { identifiant: "", mot_de_passe: "" }
  });

  useEffect(() => {
    if (status === "authenticated" && user) {
      window.location.assign(destinationForRole(user.role));
    }
  }, [status, user]);

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values.identifiant, values.mot_de_passe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    }
  });

  return (
    <main className="login-screen">
      <section className="login-panel">
        <div className="brand login-brand">
          <HeartPulse size={24} />
          <div>
            <strong>HealthAI</strong>
            <span>Coaching</span>
          </div>
        </div>
        <div className="page-heading">
          <span className="eyebrow">Authentification</span>
          <h1>Acces au tableau de bord</h1>
          <p>Connectez-vous avec vos identifiants HealthAI.</p>
        </div>
        <form onSubmit={onSubmit} className="form-stack">
          <Field label="Identifiant" error={form.formState.errors.identifiant?.message}>
            <Input autoComplete="username" {...form.register("identifiant")} />
          </Field>
          <Field label="Mot de passe" error={form.formState.errors.mot_de_passe?.message}>
            <Input type="password" autoComplete="current-password" {...form.register("mot_de_passe")} />
          </Field>
          {error ? <div className="form-error">{error}</div> : null}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Connexion..." : "Se connecter"}
          </Button>
          <Link href="/forgot-password" className="muted" style={{ textAlign: "center" }}>
            Mot de passe oublie ?
          </Link>
        </form>
      </section>
    </main>
  );
}
