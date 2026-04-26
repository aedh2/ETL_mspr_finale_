import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SeancesService } from './seances.service';

function buildPrisma(overrides: Record<string, unknown>): PrismaService {
  return overrides as unknown as PrismaService;
}

describe('SeancesService.byId — ownership', () => {
  it('returns the séance when it belongs to the user', async () => {
    const prisma = buildPrisma({
      seanceEntrainement: {
        findFirst: vi.fn().mockResolvedValue({
          seanceId: 7,
          utilisateurId: 1,
          dateSeance: new Date('2026-04-01'),
          typeEntrainement: 'YOGA',
          dureeSeanceMin: 60,
          caloriesBruleesTotal: 300,
          niveauExperience: 'DEBUTANT',
          eauL: 1,
        }),
      },
    });
    const svc = new SeancesService(prisma);
    const out = await svc.byId(1, 7);
    expect(out.id).toBe(7);
    expect(prisma.seanceEntrainement.findFirst).toHaveBeenCalledWith({
      where: { seanceId: 7, utilisateurId: 1 },
    });
  });

  it('throws 404 when the séance belongs to another user (ownership filter)', async () => {
    const prisma = buildPrisma({
      seanceEntrainement: { findFirst: vi.fn().mockResolvedValue(null) },
    });
    const svc = new SeancesService(prisma);
    await expect(svc.byId(2, 7)).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('SeancesService.exercices — ownership avant fetch', () => {
  it("ne charge pas les lignes si la séance n'appartient pas à l'utilisateur", async () => {
    const findMany = vi.fn();
    const prisma = buildPrisma({
      seanceEntrainement: { findFirst: vi.fn().mockResolvedValue(null) },
      seanceExercice: { findMany },
    });
    const svc = new SeancesService(prisma);
    await expect(svc.exercices(99, 7)).rejects.toBeInstanceOf(NotFoundException);
    expect(findMany).not.toHaveBeenCalled();
  });
});
