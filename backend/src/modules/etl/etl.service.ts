import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CompareQueryDto } from './dto/compare.query.dto';
import { ListExecutionsQueryDto } from './dto/list-executions.query.dto';
import { ListLotsQueryDto } from './dto/list-lots.query.dto';
import { PatchLotStatutDto } from './dto/patch-lot-statut.dto';

@Injectable()
export class EtlService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- Executions ---------------------------------------------------
  async listExecutions(q: ListExecutionsQueryDto) {
    const where: Prisma.ExecutionEtlWhereInput = {
      ...(q.statut && { statut: q.statut }),
      ...(q.sourceId && { sourceId: q.sourceId }),
      ...(q.dateFrom || q.dateTo
        ? { demarreLe: { gte: q.dateFrom, lte: q.dateTo } }
        : {}),
    };
    const orderBy: Prisma.ExecutionEtlOrderByWithRelationInput = q.sortBy
      ? { [q.sortBy]: q.sortOrder }
      : { demarreLe: 'desc' };
    return paginate(this.prisma.executionEtl, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { source: true },
    });
  }

  async executionById(id: number) {
    const e = await this.prisma.executionEtl.findUnique({
      where: { executionId: id },
      include: { source: true, lots: true },
    });
    if (!e) throw new NotFoundException(`Exécution ETL ${id} introuvable`);
    return e;
  }

  // ---- Lots ---------------------------------------------------------
  async listLots(q: ListLotsQueryDto) {
    const where: Prisma.LotDonneesWhereInput = {
      ...(q.statut && { statut: q.statut }),
      ...(q.executionId && { executionId: q.executionId }),
    };
    const orderBy: Prisma.LotDonneesOrderByWithRelationInput = q.sortBy
      ? { [q.sortBy]: q.sortOrder }
      : { creeLe: 'desc' };
    return paginate(this.prisma.lotDonnees, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { execution: { include: { source: true } } },
    });
  }

  async lotById(id: number) {
    const l = await this.prisma.lotDonnees.findUnique({
      where: { lotId: id },
      include: { execution: { include: { source: true } } },
    });
    if (!l) throw new NotFoundException(`Lot ${id} introuvable`);
    return l;
  }

  async patchLotStatut(id: number, dto: PatchLotStatutDto) {
    return this.prisma.lotDonnees.update({
      where: { lotId: id },
      data: {
        statut: dto.statut,
        commentaireValidation: dto.commentaire,
        valideLe: ['VALIDE', 'REJETE'].includes(dto.statut) ? new Date() : null,
      },
    });
  }

  // ---- Sous-vues d'un lot -------------------------------------------
  async lotResume(id: number) {
    const lot = await this.lotById(id);
    const [nbRaw, nbStaging, nbControles, nbControlesErreur] = await this.prisma.$transaction([
      this.prisma.enregistrementBrut.count({ where: { lotId: id } }),
      this.prisma.stgImport.count({ where: { lotId: id } }),
      this.prisma.controleQualiteDonnee.count({ where: { lotId: id } }),
      this.prisma.controleQualiteDonnee.count({
        where: { lotId: id, niveau: { in: ['ERREUR', 'BLOQUANT'] } },
      }),
    ]);
    return { lot, compteurs: { raw: nbRaw, staging: nbStaging, controles: nbControles, controlesErreur: nbControlesErreur } };
  }

  async lotRaw(id: number, page: number, pageSize: number) {
    return paginate(this.prisma.enregistrementBrut, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'asc' },
      page,
      pageSize,
    });
  }

  async lotStaging(id: number, page: number, pageSize: number) {
    return paginate(this.prisma.stgImport, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'asc' },
      page,
      pageSize,
    });
  }

  async lotControles(id: number, page: number, pageSize: number) {
    return paginate(this.prisma.controleQualiteDonnee, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'desc' },
      page,
      pageSize,
      include: { regle: true },
    });
  }

  async lotImpacts(id: number) {
    // Compte des entités impactées par lot (groupBy sur stg_import.entite)
    const grouped = await this.prisma.stgImport.groupBy({
      by: ['entite', 'statutValidation'],
      where: { lotId: id },
      _count: { _all: true },
    });
    return grouped.map((g) => ({
      entite: g.entite,
      statut: g.statutValidation,
      nb: g._count._all,
    }));
  }

  // ---- Compare brut vs normalisé ------------------------------------
  async compare(q: CompareQueryDto) {
    const where: Prisma.StgImportWhereInput = {
      lotId: q.lotId,
      entite: q.entite,
      ...(q.refExterne && { refExterne: q.refExterne }),
    };
    const stagings = await this.prisma.stgImport.findMany({
      where,
      orderBy: { creeLe: 'asc' },
      take: 50,
    });
    if (stagings.length === 0) return { items: [] };

    const refs = stagings.map((s) => s.refExterne).filter((r): r is string => !!r);
    const bruts = await this.prisma.enregistrementBrut.findMany({
      where: { lotId: q.lotId, entite: q.entite, refExterne: { in: refs } },
    });
    const brutByRef = new Map(bruts.map((b) => [b.refExterne, b]));
    const controles = await this.prisma.controleQualiteDonnee.findMany({
      where: { lotId: q.lotId, entite: q.entite, refExterne: { in: refs } },
    });
    const ctrlByRef = new Map<string, typeof controles>();
    for (const c of controles) {
      const key = c.refExterne ?? '';
      const arr = ctrlByRef.get(key) ?? [];
      arr.push(c);
      ctrlByRef.set(key, arr);
    }

    return {
      items: stagings.map((s) => ({
        refExterne: s.refExterne,
        statutValidation: s.statutValidation,
        codeRejetPotentiel: s.codeRejetPotentiel,
        sourcePayload: tryJson(s.sourcePayloadJson),
        normalisePayload: tryJson(s.payloadNormaliseJson),
        brutPayload: tryJson(brutByRef.get(s.refExterne ?? '')?.payloadJson ?? null),
        controles: ctrlByRef.get(s.refExterne ?? '') ?? [],
      })),
    };
  }
}

function tryJson(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
