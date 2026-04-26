import { Aliment } from '@prisma/client';

export interface AlimentResponse {
  id: number;
  nom: string;
  categorie: string | null;
  caloriesKcal: number | null;
  proteinesG: number | null;
  glucidesG: number | null;
  lipidesG: number | null;
}

export function mapAliment(a: Aliment): AlimentResponse {
  return {
    id: a.alimentId,
    nom: a.nom,
    categorie: a.categorie,
    caloriesKcal: a.caloriesKcal,
    proteinesG: a.proteinesG,
    glucidesG: a.glucidesG,
    lipidesG: a.lipidesG,
  };
}
