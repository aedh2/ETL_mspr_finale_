"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, configureApiAuth } from "@/src/lib/api";
import { canAccessRole, destinationForRole } from "@/src/lib/permissions";
import type { Role, User } from "@/src/types/domain";

type AuthStatus = "loading" | "authenticated" | "anonymous";

type AuthContextValue = {
  user: User | null;
  accessToken: string | null;
  status: AuthStatus;
  login: (identifiant: string, motDePasse: string) => Promise<void>;
  register: (values: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  canAccess: (roles: Role[]) => boolean;
};

export type RegisterPayload = {
  nom_utilisateur: string;
  email: string;
  mot_de_passe: string;
  prenom?: string;
  nom?: string;
  date_naissance?: string;
  genre?: "Homme" | "Femme" | "Autre" | "Inconnu";
  taille_cm?: number;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    configureApiAuth({
      getToken: () => accessToken,
      setToken: setAccessToken,
      onUnauthorized: () => {
        setUser(null);
        setStatus("anonymous");
        if (pathname !== "/login") router.replace("/login");
      }
    });
  }, [accessToken, pathname, router]);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ access_token: string }>("/api/auth/refresh", { method: "POST", auth: false, retry: false })
      .then(async (tokenPayload) => {
        if (!mounted) return;
        setAccessToken(tokenPayload.access_token);
        const currentUser = await apiRequest<User>("/api/auth/me", {
          headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
          retry: false
        });
        if (!mounted) return;
        setUser(currentUser);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!mounted) return;
        setAccessToken(null);
        setUser(null);
        setStatus("anonymous");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      status,
      login: async (identifiant, motDePasse) => {
        const tokenPayload = await apiRequest<{ access_token: string }>("/api/auth/login", {
          method: "POST",
          auth: false,
          body: { identifiant, mot_de_passe: motDePasse }
        });
        setAccessToken(tokenPayload.access_token);
        const currentUser = await apiRequest<User>("/api/auth/me", {
          headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
          retry: false
        });
        setUser(currentUser);
        setStatus("authenticated");
        router.replace(destinationForRole(currentUser.role));
      },
      register: async (values) => {
        const tokenPayload = await apiRequest<{ access_token: string }>("/api/auth/register", {
          method: "POST",
          auth: false,
          body: values
        });
        setAccessToken(tokenPayload.access_token);
        const currentUser = await apiRequest<User>("/api/auth/me", {
          headers: { Authorization: `Bearer ${tokenPayload.access_token}` },
          retry: false
        });
        setUser(currentUser);
        setStatus("authenticated");
        router.replace("/me/dashboard");
      },
      logout: async () => {
        await apiRequest("/api/auth/logout", { method: "POST", auth: false }).catch(() => undefined);
        setAccessToken(null);
        setUser(null);
        setStatus("anonymous");
        router.replace("/login");
      },
      canAccess: (roles) => canAccessRole(user?.role, roles)
    }),
    [accessToken, router, status, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}

export { destinationForRole };
