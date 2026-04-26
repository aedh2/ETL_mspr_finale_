import {
  ControleQualiteDonnee,
  EnregistrementBrut,
  ExecutionEtl,
  LotDonnees,
  RegleQualite,
  SourceDonnees,
  StgImport,
} from '@prisma/client';

export interface SourceMini {
  id: number;
  nom: string;
  typeSource: string;
  formatSource: string;
  actif: boolean;
}

export function mapSourceMini(s: SourceDonnees | null): SourceMini | null {
  if (!s) return null;
  return {
    id: s.sourceId,
    nom: s.nom,
    typeSource: s.typeSource,
    formatSource: s.formatSource,
    actif: s.actif,
  };
}

export interface ExecutionResponse {
  id: number;
  statut: string;
  demarreLe: Date;
  termineLe: Date | null;
  lignesLues: number;
  lignesValides: number;
  lignesInvalides: number;
  tauxQualite: number | null;
  source: SourceMini | null;
}

export function mapExecution(e: ExecutionEtl & { source?: SourceDonnees | null }): ExecutionResponse {
  return {
    id: e.executionId,
    statut: e.statut,
    demarreLe: e.demarreLe,
    termineLe: e.termineLe,
    lignesLues: e.lignesLues,
    lignesValides: e.lignesValides,
    lignesInvalides: e.lignesInvalides,
    tauxQualite: e.tauxQualite,
    source: e.source !== undefined ? mapSourceMini(e.source) : null,
  };
}

export interface LotResponse {
  id: number;
  executionId: number;
  nomLot: string | null;
  statut: string;
  valideLe: Date | null;
  commentaireValidation: string | null;
  creeLe: Date;
  execution: ExecutionResponse | null;
}

export function mapLot(
  l: LotDonnees & { execution?: (ExecutionEtl & { source?: SourceDonnees | null }) | null },
): LotResponse {
  return {
    id: l.lotId,
    executionId: l.executionId,
    nomLot: l.nomLot,
    statut: l.statut,
    valideLe: l.valideLe,
    commentaireValidation: l.commentaireValidation,
    creeLe: l.creeLe,
    execution: l.execution ? mapExecution(l.execution) : null,
  };
}

export interface RawResponse {
  id: number;
  entite: string;
  refExterne: string | null;
  payload: unknown;
  creeLe: Date;
}

export function mapRaw(r: EnregistrementBrut): RawResponse {
  return {
    id: r.enregistrementId,
    entite: r.entite,
    refExterne: r.refExterne,
    payload: tryJson(r.payloadJson),
    creeLe: r.creeLe,
  };
}

export interface StagingResponse {
  id: number;
  entite: string;
  refExterne: string | null;
  estParseable: boolean;
  statutValidation: string;
  codeRejetPotentiel: string | null;
  sourcePayload: unknown;
  normalisePayload: unknown;
  creeLe: Date;
}

export function mapStaging(s: StgImport): StagingResponse {
  return {
    id: s.stgId,
    entite: s.entite,
    refExterne: s.refExterne,
    estParseable: s.estParseable,
    statutValidation: s.statutValidation,
    codeRejetPotentiel: s.codeRejetPotentiel,
    sourcePayload: tryJson(s.sourcePayloadJson),
    normalisePayload: tryJson(s.payloadNormaliseJson),
    creeLe: s.creeLe,
  };
}

export interface ControleResponse {
  id: number;
  executionId: number;
  lotId: number | null;
  regleId: number | null;
  entite: string;
  refExterne: string | null;
  refLigne: number | null;
  nomChamp: string | null;
  niveau: string;
  typeControle: string;
  decisionFinale: string;
  codeControle: string | null;
  description: string | null;
  etapePipeline: string;
  payload: unknown;
  creeLe: Date;
  regle: RegleResponse | null;
}

export function mapControle(
  c: ControleQualiteDonnee & { regle?: RegleQualite | null },
): ControleResponse {
  return {
    id: c.controleId,
    executionId: c.executionId,
    lotId: c.lotId,
    regleId: c.regleId,
    entite: c.entite,
    refExterne: c.refExterne,
    refLigne: c.refLigne,
    nomChamp: c.nomChamp,
    niveau: c.niveau,
    typeControle: c.typeControle,
    decisionFinale: c.decisionFinale,
    codeControle: c.codeControle,
    description: c.description,
    etapePipeline: c.etapePipeline,
    payload: tryJson(c.payloadJson),
    creeLe: c.creeLe,
    regle: c.regle ? mapRegle(c.regle) : null,
  };
}

export interface RegleResponse {
  id: number;
  entite: string;
  codeRegle: string;
  typeRegle: string;
  severite: string;
  actif: boolean;
}

export function mapRegle(r: RegleQualite): RegleResponse {
  return {
    id: r.regleId,
    entite: r.entite,
    codeRegle: r.codeRegle,
    typeRegle: r.typeRegle,
    severite: r.severite,
    actif: r.actif,
  };
}

function tryJson(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
