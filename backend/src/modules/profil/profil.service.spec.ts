import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ProfilService } from './profil.service';

function buildPrisma(transactionResult: unknown[]): PrismaService {
  return {
    $transaction: vi.fn().mockResolvedValue(transactionResult),
  } as unknown as PrismaService;
}

describe('ProfilService.dashboard — agrégation KPI', () => {
  it('moyenne sommeil = arrondie à 2 décimales sur valeurs présentes uniquement', async () => {
    const prisma = buildPrisma([
      { poidsKg: 75, imc: 22.5 }, // latestBio
      [{ dureeSommeilH: 7 }, { dureeSommeilH: 8 }, { dureeSommeilH: null }, { dureeSommeilH: 6.5 }], // sleepRecent
      { _count: { _all: 3 }, _sum: { caloriesBruleesTotal: 850.7, dureeSeanceMin: 180 } },
      { _count: { _all: 5 }, _sum: { caloriesTotalesKcal: 4321.4 } },
      { objectifId: 12, typeObjectif: 'PERTE_POIDS', dateDebut: new Date('2026-01-01') },
    ]);
    const svc = new ProfilService(prisma);
    const k = await svc.dashboard(1);
    expect(k.poidsActuel).toBe(75);
    expect(k.imcActuel).toBe(22.5);
    expect(k.dureeSommeilMoyenne7j).toBe(7.17); // (7+8+6.5)/3 = 7.166... → 7.17
    expect(k.caloriesBruleesSemaine).toBe(851);
    expect(k.caloriesConsommeesSemaine).toBe(4321);
    expect(k.nbSeancesSemaine).toBe(3);
    expect(k.nbPlatsSemaine).toBe(5);
    expect(k.objectifActif?.id).toBe(12);
  });

  it("renvoie nulls quand il n'y a aucune donnée", async () => {
    const prisma = buildPrisma([
      null, // pas de bio
      [], // pas de sommeil
      { _count: { _all: 0 }, _sum: { caloriesBruleesTotal: null, dureeSeanceMin: null } },
      { _count: { _all: 0 }, _sum: { caloriesTotalesKcal: null } },
      null, // pas d'objectif
    ]);
    const svc = new ProfilService(prisma);
    const k = await svc.dashboard(1);
    expect(k.poidsActuel).toBeNull();
    expect(k.dureeSommeilMoyenne7j).toBeNull();
    expect(k.caloriesBruleesSemaine).toBe(0);
    expect(k.objectifActif).toBeNull();
  });
});
