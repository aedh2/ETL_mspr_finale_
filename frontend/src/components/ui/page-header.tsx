export function PageHeader({
  title,
  eyebrow,
  actions
}: {
  title: string;
  eyebrow: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className={actions ? "page-title-row" : "page-heading"}>
      <div className="page-heading">
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {actions}
    </div>
  );
}
