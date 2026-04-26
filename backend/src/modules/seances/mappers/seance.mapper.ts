import { Exercice, SeanceEntrainement, SeanceExercice } from '@prisma/client';

export interface SeanceResponse {
  id: number;
  dateSeance: Date;
  type: string | null;
  dureeMin: number | null;
  caloriesBrulees: number | null;
  niveauExperience: string | null;
  eauL: number | null;
}

export function mapSeance(s: SeanceEntrainement): SeanceResponse {
  return {
    id: s.seanceId,
    dateSeance: s.dateSeance,
    type: s.typeEntrainement,
    dureeMin: s.dureeSeanceMin,
    caloriesBrulees: s.caloriesBruleesTotal,
    niveauExperience: s.niveauExperience,
    eauL: s.eauL,
  };
}

export interface SeanceExerciceResponse {
  id: number;
  ordre: number;
  exercice: { id: number; nom: string; bodyPart: string | null };
  series: number | null;
  repetitions: number | null;
  chargeKg: number | null;
  dureeMin: number | null;
  caloriesEstimees: number | null;
  commentaire: string | null;
}

export function mapSeanceExercice(
  se: SeanceExercice & { exercice: Exercice },
): SeanceExerciceResponse {
  return {
    id: se.seanceExerciceId,
    ordre: se.ordreExercice,
    exercice: {
      id: se.exercice.exerciceId,
      nom: se.exercice.nom,
      bodyPart: se.exercice.bodyPartPrincipale,
    },
    series: se.seriesNb,
    repetitions: se.repetitionsNb,
    chargeKg: se.chargeKg,
    dureeMin: se.dureeMin,
    caloriesEstimees: se.caloriesBruleesEstimees,
    commentaire: se.commentaire,
  };
}
