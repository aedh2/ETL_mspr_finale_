import { MesureSommeilSante } from '@prisma/client';

export interface SommeilResponse {
  id: number;
  mesureLe: Date;
  profession: string | null;
  dureeSommeilH: number | null;
  qualiteSommeilScore: number | null;
  stressScore: number | null;
  tensionSystolique: number | null;
  tensionDiastolique: number | null;
  frequenceCardiaqueBpm: number | null;
  pasJour: number | null;
  troubleSommeil: string | null;
}

export function mapSommeil(m: MesureSommeilSante): SommeilResponse {
  return {
    id: m.mesureSommeilId,
    mesureLe: m.mesureLe,
    profession: m.profession,
    dureeSommeilH: m.dureeSommeilH,
    qualiteSommeilScore: m.qualiteSommeilScore,
    stressScore: m.stressScore,
    tensionSystolique: m.tensionSystolique,
    tensionDiastolique: m.tensionDiastolique,
    frequenceCardiaqueBpm: m.frequenceCardiaqueBpm,
    pasJour: m.pasJour,
    troubleSommeil: m.troubleSommeilNormalise,
  };
}
