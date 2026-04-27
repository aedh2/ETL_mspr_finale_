import { AlertCircle, Database, Loader2 } from "lucide-react";
import { Button } from "@/src/components/ui/button";

export function LoadingState({ label = "Chargement des donnees..." }: { label?: string }) {
  return (
    <div className="state">
      <Loader2 className="spin" size={18} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="state state-error">
      <AlertCircle size={18} />
      <span>{message || "Impossible de charger les donnees."}</span>
      {onRetry ? <Button variant="secondary" onClick={onRetry}>Reessayer</Button> : null}
    </div>
  );
}

export function EmptyState({ label = "Aucune donnee disponible." }: { label?: string }) {
  return (
    <div className="state">
      <Database size={18} />
      <span>{label}</span>
    </div>
  );
}
