import type { LucideIcon } from "lucide-react";

export function MetricCard({
  label,
  value,
  hint,
  icon: Icon
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <article className="metric-card">
      <div>
        <p>{label}</p>
        <strong>{value ?? "N/A"}</strong>
        {hint ? <span>{hint}</span> : null}
      </div>
      {Icon ? <Icon size={20} /> : null}
    </article>
  );
}

export function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="chart-card">
      <h2>{title}</h2>
      <div className="chart-body">{children}</div>
    </section>
  );
}
