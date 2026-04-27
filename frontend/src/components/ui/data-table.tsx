import { EmptyState } from "@/src/components/ui/states";

export type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: "right" | "left";
};

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  emptyLabel
}: {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => React.Key;
  emptyLabel?: string;
}) {
  if (!rows.length) {
    return <EmptyState label={emptyLabel} />;
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.align === "right" ? "align-right" : undefined}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((column) => (
                <td key={column.key} className={column.align === "right" ? "align-right" : undefined}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
