import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Request } from 'express';
import { Observable, map } from 'rxjs';
import { PaginatedEnvelope, isPaginatedResult } from '../pagination/paginated-result';

@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      map((result: unknown) => {
        if (isPaginatedResult(result)) {
          const page = parsePositiveInt(req.query.page) ?? 1;
          const pageSize = parsePositiveInt(req.query.pageSize) ?? 20;
          const totalPages = pageSize > 0 ? Math.ceil(result.total / pageSize) : 0;
          const filters = extractFilters(req.query);
          const env: PaginatedEnvelope<unknown> = {
            data: result.data,
            meta: { page, pageSize, total: result.total, totalPages },
            filters,
          };
          return env;
        }
        return { data: result };
      }),
    );
  }
}

function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) || n < 1 ? null : n;
}

function extractFilters(query: Request['query']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(query)) {
    if (k === 'page' || k === 'pageSize') continue;
    out[k] = v;
  }
  return out;
}
