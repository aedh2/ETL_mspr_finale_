import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { QualiteService } from './qualite.service';

function buildPrisma(transactionResult: unknown[]): PrismaService {
  return {
    controleQualiteDonnee: { count: vi.fn().mockResolvedValue(0) },
    $transaction: vi.fn().mockResolvedValue(transactionResult),
  } as unknown as PrismaService;
}

describe('QualiteService.kpis — taux acceptation', () => {
  it("retourne 0 quand il n'y a aucun contrôle (pas de division par 0)", async () => {
    const svc = new QualiteService(buildPrisma([0, 0, 0, 0, 0]));
    const k = await svc.kpis();
    expect(k).toEqual({
      totalControles: 0,
      totalErreurs: 0,
      totalAvertissements: 0,
      totalRejetes: 0,
      totalAcceptes: 0,
      tauxAcceptation: 0,
    });
  });

  it('calcule le taux à 2 décimales (76.92 sur 13 contrôles dont 10 acceptés)', async () => {
    const svc = new QualiteService(buildPrisma([13, 2, 1, 3, 10]));
    const k = await svc.kpis();
    expect(k.totalControles).toBe(13);
    expect(k.totalAcceptes).toBe(10);
    expect(k.tauxAcceptation).toBe(76.92);
  });
});
