import { MesureBiometrique } from '@prisma/client';

export interface BiometrieResponse {
  id: number;
  mesureLe: Date;
  poidsKg: number | null;
  tailleCm: number | null;
  imc: number | null;
  tauxMasseGrasse: number | null;
  bpmRepos: number | null;
  bpmMoyen: number | null;
  bpmMax: number | null;
  eauL: number | null;
}

export function mapBiometrie(m: MesureBiometrique): BiometrieResponse {
  return {
    id: m.mesureId,
    mesureLe: m.mesureLe,
    poidsKg: m.poidsKg,
    tailleCm: m.tailleCm,
    imc: m.imc,
    tauxMasseGrasse: m.tauxMasseGrasse,
    bpmRepos: m.bpmRepos,
    bpmMoyen: m.bpmMoyen,
    bpmMax: m.bpmMax,
    eauL: m.eauL,
  };
}
