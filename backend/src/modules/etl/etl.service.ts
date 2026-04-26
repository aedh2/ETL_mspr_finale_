import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CompareQueryDto } from './dto/compare.query.dto';
import { ListExecutionsQueryDto } from './dto/list-executions.query.dto';
import { ListLotsQueryDto } from './dto/list-lots.query.dto';
import { PatchLotStatutDto } from './dto/patch-lot-statut.dto';
import {
  ControleResponse,
  ExecutionResponse,
  LotResponse,
  RawResponse,
  StagingResponse,
  mapControle,
  mapExecution,
  mapLot,
  mapRaw,
  mapStaging,
} from './mappers/etl.mapper';

const EXEC_SORT = ['demarreLe', 'termineLe', 'statut', 'tauxQualite'] as const;
const LOT_SORT = ['creeLe', 'statut', 'valideLe'] as const;

@Injectable()
export class EtlService {
  constructor(private readonly prisma: PrismaService) {}

  // ---- Executions ---------------------------------------------------
  async listExecutions(q: ListExecutionsQueryDto): Promise<{ data: ExecutionResponse[]; total: number }> {
    const where: Prisma.ExecutionEtlWhereInput = {
      ...(q.statut && { statut: q.statut }),
      ...(q.sourceId && { sourceId: q.sourceId }),
      ...(q.dateFrom || q.dateTo
        ? { demarreLe: { gte: q.dateFrom, lte: q.dateTo } }
        : {}),
    };
    const orderBy = buildOrderBy(EXEC_SORT, 'demarreLe', q.sortBy, q.sortOrder);
    const result = await paginate(this.prisma.executionEtl, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { source: true },
    });
    return { data: result.data.map((e: any) => mapExecution(e)), total: result.total };
  }

  async executionById(id: number): Promise<ExecutionResponse & { lots: LotResponse[] }> {
    const e = await this.prisma.executionEtl.findUnique({
      where: { executionId: id },
      include: { source: true, lots: true },
    });
    if (!e) throw new NotFoundException(`Exécution ETL ${id} introuvable`);
    return { ...mapExecution(e), lots: e.lots.map((l) => mapLot(l)) };
  }

  // ---- Lots ---------------------------------------------------------
  async listLots(q: ListLotsQueryDto): Promise<{ data: LotResponse[]; total: number }> {
    const where: Prisma.LotDonneesWhereInput = {
      ...(q.statut && { statut: q.statut }),
      ...(q.executionId && { executionId: q.executionId }),
    };
    const orderBy = buildOrderBy(LOT_SORT, 'creeLe', q.sortBy, q.sortOrder);
    const result = await paginate(this.prisma.lotDonnees, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { execution: { include: { source: true } } },
    });
    return { data: result.data.map((l: any) => mapLot(l)), total: result.total };
  }

  async lotById(id: number): Promise<LotResponse> {
    const l = await this.prisma.lotDonnees.findUnique({
      where: { lotId: id },
      include: { execution: { include: { source: true } } },
    });
    if (!l) throw new NotFoundException(`Lot ${id} introuvable`);
    return mapLot(l);
  }

  async patchLotStatut(id: number, dto: PatchLotStatutDto): Promise<LotResponse> {
    const updated = await this.prisma.lotDonnees.update({
      where: { lotId: id },
      data: {
        statut: dto.statut,
        commentaireValidation: dto.commentaire,
        valideLe: ['VALIDE', 'REJETE'].includes(dto.statut) ? new Date() : null,
      },
      include: { execution: { include: { source: true } } },
    });
    return mapLot(updated);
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
    return {
      lot,
      compteurs: {
        raw: nbRaw,
        staging: nbStaging,
        controles: nbControles,
        controlesErreur: nbControlesErreur,
      },
    };
  }

  async lotRaw(id: number, page: number, pageSize: number): Promise<{ data: RawResponse[]; total: number }> {
    const result = await paginate(this.prisma.enregistrementBrut, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'asc' },
      page,
      pageSize,
    });
    return { data: result.data.map(mapRaw), total: result.total };
  }

  async lotStaging(id: number, page: number, pageSize: number): Promise<{ data: StagingResponse[]; total: number }> {
    const result = await paginate(this.prisma.stgImport, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'asc' },
      page,
      pageSize,
    });
    return { data: result.data.map(mapStaging), total: result.total };
  }

  async lotControles(id: number, page: number, pageSize: number): Promise<{ data: ControleResponse[]; total: number }> {
    const result = await paginate(this.prisma.controleQualiteDonnee, this.prisma, {
      where: { lotId: id },
      orderBy: { creeLe: 'desc' },
      page,
      pageSize,
      include: { regle: true },
    });
    return { data: result.data.map((c: any) => mapControle(c)), total: result.total };
  }

  async lotImpacts(id: number) {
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
      include: { regle: true },
    });
    const ctrlByRef = new Map<string, ControleResponse[]>();
    for (const c of controles) {
      const key = c.refExterne ?? '';
      const arr = ctrlByRef.get(key) ?? [];
      arr.push(mapControle(c));
      ctrlByRef.set(key, arr);
    }

    return {
      items: stagings.map((s) => {
        const stg = mapStaging(s);
        const brut = brutByRef.get(s.refExterne ?? '');
        return {
          refExterne: stg.refExterne,
          statutValidation: stg.statutValidation,
          codeRejetPotentiel: stg.codeRejetPotentiel,
          brut: brut ? mapRaw(brut) : null,
          staging: stg,
          controles: ctrlByRef.get(s.refExterne ?? '') ?? [],
        };
      }),
    };
  }
}
