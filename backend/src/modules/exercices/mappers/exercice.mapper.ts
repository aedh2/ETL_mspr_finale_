import { Exercice } from '@prisma/client';

export interface ExerciceResponse {
  id: number;
  externalId: string;
  nom: string;
  bodyPart: string | null;
  muscleCible: string | null;
  equipement: string | null;
  gif180Path: string | null;
  gif360Path: string | null;
}

export function mapExercice(e: Exercice): ExerciceResponse {
  return {
    id: e.exerciceId,
    externalId: e.externalId,
    nom: e.nom,
    bodyPart: e.bodyPartPrincipale,
    muscleCible: e.muscleCiblePrincipal,
    equipement: e.equipementPrincipal,
    gif180Path: e.gif180Path,
    gif360Path: e.gif360Path,
  };
}

export interface ExerciceDetailResponse extends ExerciceResponse {
  instructions: unknown;
  muscles: unknown;
}

export function mapExerciceDetail(e: Exercice): ExerciceDetailResponse {
  return {
    ...mapExercice(e),
    instructions: parseJson(e.instructionsJson),
    muscles: parseJson(e.musclesJson),
  };
}

function parseJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
