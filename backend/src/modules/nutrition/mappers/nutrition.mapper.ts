import { Aliment, JournalAlimentaire, Plat } from '@prisma/client';

export interface PlatResponse {
  id: number;
  consommeLe: Date;
  typeRepas: string | null;
  nomPlat: string | null;
  caloriesTotalesKcal: number | null;
}

export function mapPlat(p: Plat): PlatResponse {
  return {
    id: p.platId,
    consommeLe: p.consommeLe,
    typeRepas: p.typeRepas,
    nomPlat: p.nomPlat,
    caloriesTotalesKcal: p.caloriesTotalesKcal,
  };
}

export interface JournalResponse {
  id: number;
  platId: number | null;
  alimentId: number | null;
  consommeLe: Date;
  typeRepas: string | null;
  alimentNom: string | null;
  quantite: number | null;
  unite: string | null;
  caloriesKcal: number | null;
  eauMl: number | null;
}

export function mapJournal(j: JournalAlimentaire & { aliment?: Aliment | null }): JournalResponse {
  return {
    id: j.journalId,
    platId: j.platId,
    alimentId: j.alimentId,
    consommeLe: j.consommeLe,
    typeRepas: j.typeRepas,
    alimentNom: j.aliment?.nom ?? j.alimentNomLibre,
    quantite: j.quantite,
    unite: j.uniteQuantite,
    caloriesKcal: j.caloriesKcal,
    eauMl: j.eauMl,
  };
}

export interface PlatDetailResponse extends PlatResponse {
  lignes: JournalResponse[];
  caloriesSommeLignes: number;
}
