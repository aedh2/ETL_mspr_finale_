"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { HeartPulse } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/src/components/ui/button";
import { Field, Input, Select } from "@/src/components/ui/forms";
import { destinationForRole, useAuth } from "@/src/features/auth/auth-provider";

const loginSchema = z.object({
  identifiant: z.string().min(1, "Identifiant requis"),
  mot_de_passe: z.string().min(1, "Mot de passe requis")
});

const signupSchema = z.object({
  nom_utilisateur: z.string().min(1, "Identifiant requis"),
  email: z.string().min(1, "Email requis").email("Email invalide."),
  mot_de_passe: z.string().min(6, "Le mot de passe doit contenir au moins 6 caracteres."),
  confirmation: z.string().min(1, "Confirmation requise"),
  prenom: z.string().optional(),
  nom: z.string().optional(),
  genre: z.enum(["Inconnu", "Homme", "Femme", "Autre"]).optional(),
  taille_cm: z.string().optional().refine((value) => {
    if (!value) return true;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 50 && parsed <= 260;
  }, "Taille invalide."),
  date_naissance: z.string().optional()
}).refine((values) => values.mot_de_passe === values.confirmation, {
  path: ["confirmation"],
  message: "Les mots de passe ne correspondent pas."
});

type LoginForm = z.infer<typeof loginSchema>;
type SignupForm = z.infer<typeof signupSchema>;
type AuthMode = "login" | "signup";

export default function LoginPage() {
  const { login, register: registerAccount, status, user } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [error, setError] = useState<string | null>(null);
  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifiant: "", mot_de_passe: "" }
  });
  const signupForm = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      nom_utilisateur: "",
      email: "",
      mot_de_passe: "",
      confirmation: "",
      prenom: "",
      nom: "",
      genre: "Inconnu",
      taille_cm: "",
      date_naissance: ""
    }
  });

  useEffect(() => {
    if (status === "authenticated" && user) {
      window.location.assign(destinationForRole(user.role));
    }
  }, [status, user]);

  useEffect(() => {
    setError(null);
  }, [mode]);

  const onLoginSubmit = loginForm.handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values.identifiant, values.mot_de_passe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    }
  });

  const onSignupSubmit = signupForm.handleSubmit(async (values) => {
    setError(null);
    try {
      await registerAccount({
        nom_utilisateur: values.nom_utilisateur,
        email: values.email,
        mot_de_passe: values.mot_de_passe,
        ...(values.prenom ? { prenom: values.prenom } : {}),
        ...(values.nom ? { nom: values.nom } : {}),
        ...(values.genre ? { genre: values.genre } : {}),
        ...(values.taille_cm ? { taille_cm: Number(values.taille_cm) } : {}),
        ...(values.date_naissance ? { date_naissance: values.date_naissance } : {})
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Creation de compte impossible.");
    }
  });

  const isLogin = mode === "login";
  const title = isLogin ? "Acces au tableau de bord" : "Creer votre compte";
  const subtitle = isLogin ? "Connectez-vous avec vos identifiants HealthAI." : "Creez un compte utilisateur HealthAI.";

  return (
    <main className="login-screen">
      <section className="login-panel auth-panel">
        <div className="brand login-brand">
          <HeartPulse size={24} />
          <div>
            <strong>HealthAI</strong>
            <span>Coaching</span>
          </div>
        </div>
        <div className="page-heading">
          <span className="eyebrow">Authentification</span>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="auth-mode-toggle" role="tablist" aria-label="Choisir le mode d'authentification">
          <Button type="button" variant={isLogin ? "primary" : "secondary"} onClick={() => setMode("login")}>
            Se connecter
          </Button>
          <Button type="button" variant={!isLogin ? "primary" : "secondary"} onClick={() => setMode("signup")}>
            Creer un compte
          </Button>
        </div>

        {isLogin ? (
          <form onSubmit={onLoginSubmit} className="form-stack">
            <Field label="Identifiant" error={loginForm.formState.errors.identifiant?.message}>
              <Input autoComplete="username" {...loginForm.register("identifiant")} />
            </Field>
            <Field label="Mot de passe" error={loginForm.formState.errors.mot_de_passe?.message}>
              <Input type="password" autoComplete="current-password" {...loginForm.register("mot_de_passe")} />
            </Field>
            {error ? <div className="form-error">{error}</div> : null}
            <Button type="submit" disabled={loginForm.formState.isSubmitting}>
              {loginForm.formState.isSubmitting ? "Connexion..." : "Se connecter"}
            </Button>
            <Link href="/forgot-password" className="muted auth-link">
              Mot de passe oublie ?
            </Link>
            <button type="button" className="auth-switch-link" onClick={() => setMode("signup")}>
              Pas encore de compte ? Creer un compte
            </button>
          </form>
        ) : (
          <form onSubmit={onSignupSubmit} className="form-stack">
            <Field label="Identifiant" error={signupForm.formState.errors.nom_utilisateur?.message}>
              <Input autoComplete="username" {...signupForm.register("nom_utilisateur")} />
            </Field>
            <Field label="Email" error={signupForm.formState.errors.email?.message}>
              <Input type="email" autoComplete="email" {...signupForm.register("email")} />
            </Field>
            <div className="auth-form-grid">
              <Field label="Mot de passe" error={signupForm.formState.errors.mot_de_passe?.message}>
                <Input type="password" autoComplete="new-password" {...signupForm.register("mot_de_passe")} />
              </Field>
              <Field label="Confirmer" error={signupForm.formState.errors.confirmation?.message}>
                <Input type="password" autoComplete="new-password" {...signupForm.register("confirmation")} />
              </Field>
            </div>
            <div className="auth-form-grid">
              <Field label="Prenom" error={signupForm.formState.errors.prenom?.message}>
                <Input autoComplete="given-name" {...signupForm.register("prenom")} />
              </Field>
              <Field label="Nom" error={signupForm.formState.errors.nom?.message}>
                <Input autoComplete="family-name" {...signupForm.register("nom")} />
              </Field>
            </div>
            <div className="auth-form-grid">
              <Field label="Genre" error={signupForm.formState.errors.genre?.message}>
                <Select {...signupForm.register("genre")}>
                  <option value="Inconnu">Inconnu</option>
                  <option value="Homme">Homme</option>
                  <option value="Femme">Femme</option>
                  <option value="Autre">Autre</option>
                </Select>
              </Field>
              <Field label="Taille en cm" error={signupForm.formState.errors.taille_cm?.message}>
                <Input type="number" min="50" max="260" step="0.1" {...signupForm.register("taille_cm")} />
              </Field>
            </div>
            <Field label="Date de naissance" error={signupForm.formState.errors.date_naissance?.message}>
              <Input type="date" {...signupForm.register("date_naissance")} />
            </Field>
            {error ? <div className="form-error">{error}</div> : null}
            <Button type="submit" disabled={signupForm.formState.isSubmitting}>
              {signupForm.formState.isSubmitting ? "Creation..." : "Creer mon compte"}
            </Button>
            <button type="button" className="auth-switch-link" onClick={() => setMode("login")}>
              Deja inscrit ? Se connecter
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
