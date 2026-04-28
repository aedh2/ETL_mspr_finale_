"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartPulse, LogOut } from "lucide-react";
import { Breadcrumb } from "@/src/components/layout/Breadcrumb";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/features/auth/auth-provider";
import { appNavigation, canAccessRole } from "@/src/lib/permissions";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const visibleItems = appNavigation.filter((item) => canAccessRole(user?.role, item.roles));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <HeartPulse size={22} />
          <div>
            <strong>HealthAI</strong>
            <span>Coaching</span>
          </div>
        </div>
        <nav>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            return (
              <Link key={item.href} className={active ? "nav-link active" : "nav-link"} href={item.href}>
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">{user?.role}</span>
            <h1>{user?.prenom || user?.nom_utilisateur || "Utilisateur"}</h1>
          </div>
          <Button variant="secondary" onClick={logout}>
            <LogOut size={16} />
            Deconnexion
          </Button>
        </header>
        <Breadcrumb />
        {children}
      </main>
    </div>
  );
}
