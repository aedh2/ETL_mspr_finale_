import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { buildOrderBy } from './sort.util';

describe('buildOrderBy()', () => {
  const allowed = ['nom', 'creeLe', 'id'] as const;

  it('returns default field when sortBy is undefined', () => {
    expect(buildOrderBy(allowed, 'creeLe', undefined, 'desc')).toEqual({ creeLe: 'desc' });
  });

  it('accepts a whitelisted field', () => {
    expect(buildOrderBy(allowed, 'creeLe', 'nom', 'asc')).toEqual({ nom: 'asc' });
  });

  it('rejects an unknown field with BadRequestException', () => {
    expect(() => buildOrderBy(allowed, 'creeLe', 'evil; DROP TABLE', 'asc')).toThrow(
      BadRequestException,
    );
  });
});
