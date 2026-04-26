export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedEnvelope<T> {
  data: T[];
  meta: PaginationMeta;
  filters?: Record<string, unknown>;
}

export function isPaginatedResult<T>(value: unknown): value is PaginatedResult<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Array.isArray((value as PaginatedResult<T>).data) &&
    typeof (value as PaginatedResult<T>).total === 'number'
  );
}
