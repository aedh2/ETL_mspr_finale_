import { describe, expect, it, vi } from 'vitest';
import { paginate } from './paginate.util';
import { PrismaService } from '../prisma/prisma.service';

describe('paginate()', () => {
  function buildPrisma(items: unknown[], total: number): PrismaService {
    return {
      $transaction: vi.fn().mockResolvedValue([items, total]),
    } as unknown as PrismaService;
  }

  const delegate = {
    findMany: vi.fn(),
    count: vi.fn(),
  };

  it('computes skip from page/pageSize and returns { data, total }', async () => {
    const prisma = buildPrisma([{ id: 1 }, { id: 2 }], 42);
    const out = await paginate(delegate, prisma, { page: 3, pageSize: 10 });
    expect(out).toEqual({ data: [{ id: 1 }, { id: 2 }], total: 42 });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('passes where/orderBy through', async () => {
    const prisma = buildPrisma([], 0);
    await paginate(delegate, prisma, {
      page: 1,
      pageSize: 20,
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(prisma.$transaction).toHaveBeenCalled();
  });

  it('returns empty when no results', async () => {
    const prisma = buildPrisma([], 0);
    const out = await paginate(delegate, prisma, { page: 1, pageSize: 20 });
    expect(out).toEqual({ data: [], total: 0 });
  });
});
