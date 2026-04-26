import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NutritionService } from './nutrition.service';

function buildPrisma(overrides: Record<string, unknown>): PrismaService {
  return overrides as unknown as PrismaService;
}

describe('NutritionService.platLignes — somme calories', () => {
  it("calcule la somme des calories des lignes (vs caloriesTotalesKcal du plat)", async () => {
    const plat = {
      platId: 5,
      utilisateurId: 1,
      consommeLe: new Date('2026-04-25'),
      typeRepas: 'DEJEUNER',
      nomPlat: 'Repas test',
      caloriesTotalesKcal: 800,
    };
    const prisma = buildPrisma({
      plat: { findFirst: vi.fn().mockResolvedValue(plat) },
      journalAlimentaire: {
        findMany: vi.fn().mockResolvedValue([
          { journalId: 1, platId: 5, alimentId: null, consommeLe: plat.consommeLe, typeRepas: 'DEJEUNER', alimentNomLibre: 'Riz', quantite: 200, uniteQuantite: 'g', caloriesKcal: 250.4, eauMl: 0, aliment: null },
          { journalId: 2, platId: 5, alimentId: null, consommeLe: plat.consommeLe, typeRepas: 'DEJEUNER', alimentNomLibre: 'Poulet', quantite: 150, uniteQuantite: 'g', caloriesKcal: 300, eauMl: 0, aliment: null },
          { journalId: 3, platId: 5, alimentId: null, consommeLe: plat.consommeLe, typeRepas: 'DEJEUNER', alimentNomLibre: 'Banane', quantite: 1, uniteQuantite: 'piece', caloriesKcal: 105.6, eauMl: 0, aliment: null },
        ]),
      },
    });
    const svc = new NutritionService(prisma);
    const out = await svc.platLignes(1, 5);
    expect(out.id).toBe(5);
    expect(out.caloriesTotalesKcal).toBe(800);
    expect(out.caloriesSommeLignes).toBe(656); // 250.4 + 300 + 105.6 = 656
    expect(out.lignes).toHaveLength(3);
  });

  it('refuse si le plat n’appartient pas à l’utilisateur', async () => {
    const prisma = buildPrisma({
      plat: { findFirst: vi.fn().mockResolvedValue(null) },
      journalAlimentaire: { findMany: vi.fn() },
    });
    const svc = new NutritionService(prisma);
    await expect(svc.platLignes(99, 5)).rejects.toBeInstanceOf(NotFoundException);
  });
});
