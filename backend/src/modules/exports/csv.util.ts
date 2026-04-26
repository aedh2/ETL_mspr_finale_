/**
 * Sérialisation CSV minimaliste, sans dépendance.
 * Compatible Excel : séparateur `,`, échappement par `"` doublés, BOM UTF-8.
 */
export function csvHeader(columns: string[]): string {
  return '﻿' + columns.map(csvCell).join(',') + '\n';
}

export function csvRow(values: unknown[]): string {
  return values.map(csvCell).join(',') + '\n';
}

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v.toISOString();
  const s = typeof v === 'string' ? v : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
