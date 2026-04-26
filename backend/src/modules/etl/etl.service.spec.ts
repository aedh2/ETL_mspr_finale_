import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EtlService } from './etl.service';

function buildPrisma(overrides: Record<string, unknown>): PrismaService {
  return overrides as unknown as PrismaService;
}

describe('EtlService.compare — vue avant/après', () => {
  it('retourne items vides quand aucun staging trouvé', async () => {
    const prisma = buildPrisma({
      stgImport: { findMany: vi.fn().mockResolvedValue([]) },
    });
    const svc = new EtlService(prisma);
    const out = await svc.compare({ lotId: 1, entite: 'gym' });
    expect(out.items).toEqual([]);
  });

  it('joint brut + staging + controles par refExterne', async () => {
    const stagings = [
      {
        stgId: 1,
        entite: 'gym',
        refExterne: 'GYM_001',
        sourcePayloadJson: '{"a":1}',
        payloadNormaliseJson: '{"a":1,"normalized":true}',
        estParseable: true,
        statutValidation: 'VALIDE',
        codeRejetPotentiel: null,
        creeLe: new Date('2026-04-25'),
      },
    ];
    const bruts = [
      {
        enregistrementId: 10,
        lotId: 1,
        entite: 'gym',
        refExterne: 'GYM_001',
        payloadJson: '{"a":1}',
        creeLe: new Date('2026-04-25'),
      },
    ];
    const controles: unknown[] = [];

    const prisma = buildPrisma({
      stgImport: { findMany: vi.fn().mockResolvedValue(stagings) },
      enregistrementBrut: { findMany: vi.fn().mockResolvedValue(bruts) },
      controleQualiteDonnee: { findMany: vi.fn().mockResolvedValue(controles) },
    });
    const svc = new EtlService(prisma);
    const out = await svc.compare({ lotId: 1, entite: 'gym' });
    expect(out.items).toHaveLength(1);
    expect(out.items[0].refExterne).toBe('GYM_001');
    expect(out.items[0].brut?.id).toBe(10);
    expect(out.items[0].staging.statutValidation).toBe('VALIDE');
    expect(out.items[0].controles).toEqual([]);
  });
});
