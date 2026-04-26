import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

const PLAT_SORT = ['consommeLe', 'caloriesTotalesKcal', 'typeRepas'] as const;
const JOURNAL_SORT = ['consommeLe', 'caloriesKcal', 'typeRepas'] as const;
import { NutritionMetric } from './dto/charts.query.dto';
import { ListJournalQueryDto, ListPlatsQueryDto } from './dto/list-plats.query.dto';
import {
  JournalResponse,
  PlatDetailResponse,
  PlatResponse,
  mapJournal,
  mapPlat,
} from './mappers/nutrition.mapper';

@Injectable()
export class NutritionService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlats(utilisateurId: number, q: ListPlatsQueryDto) {
    const where: Prisma.PlatWhereInput = {
      utilisateurId,
      ...(q.dateFrom || q.dateTo ? { consommeLe: { gte: q.dateFrom, lte: q.dateTo } } : {}),
      ...(q.typeRepas ? { typeRepas: q.typeRepas } : {}),
    };
    const orderBy = buildOrderBy(PLAT_SORT, 'consommeLe', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.plat, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapPlat), total: result.total };
  }

  async platById(utilisateurId: number, platId: number): Promise<PlatResponse> {
    const p = await this.prisma.plat.findFirst({ where: { platId, utilisateurId } });
    if (!p) throw new NotFoundException(`Plat ${platId} introuvable`);
    return mapPlat(p);
  }

  async platLignes(utilisateurId: number, platId: number): Promise<PlatDetailResponse> {
    const p = await this.prisma.plat.findFirst({ where: { platId, utilisateurId } });
    if (!p) throw new NotFoundException(`Plat ${platId} introuvable`);
    const lignes = await this.prisma.journalAlimentaire.findMany({
      where: { platId },
      include: { aliment: true },
      orderBy: { journalId: 'asc' },
    });
    const lignesMapped = lignes.map(mapJournal);
    const caloriesSommeLignes = Math.round(
      lignesMapped.reduce((acc, l) => acc + (l.caloriesKcal ?? 0), 0),
    );
    return { ...mapPlat(p), lignes: lignesMapped, caloriesSommeLignes };
  }

  async listJournal(utilisateurId: number, q: ListJournalQueryDto) {
    const where: Prisma.JournalAlimentaireWhereInput = {
      utilisateurId,
      ...(q.dateFrom || q.dateTo ? { consommeLe: { gte: q.dateFrom, lte: q.dateTo } } : {}),
      ...(q.typeRepas ? { typeRepas: q.typeRepas } : {}),
    };
    const orderBy = buildOrderBy(JOURNAL_SORT, 'consommeLe', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.journalAlimentaire, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { aliment: true },
    });
    return {
      data: result.data.map((r) => mapJournal(r as JournalResponse extends infer _ ? any : never)),
      total: result.total,
    };
  }

  async charts(utilisateurId: number, metric: NutritionMetric, dateFrom?: Date, dateTo?: Date) {
    const dateFilter =
      dateFrom || dateTo ? { consommeLe: { gte: dateFrom, lte: dateTo } } : {};

    if (metric === 'mealTypePie') {
      const grouped = await this.prisma.plat.groupBy({
        by: ['typeRepas'],
        where: { utilisateurId, ...dateFilter },
        _count: { _all: true },
      });
      return grouped.map((g) => ({ type: g.typeRepas, nb: g._count._all }));
    }

    if (metric === 'topAliments') {
      const grouped = await this.prisma.journalAlimentaire.groupBy({
        by: ['alimentId', 'alimentNomLibre'],
        where: { utilisateurId, ...dateFilter },
        _count: { _all: true },
        _sum: { caloriesKcal: true },
        orderBy: { _count: { alimentId: 'desc' } },
        take: 10,
      });
      return grouped.map((g) => ({
        alimentId: g.alimentId,
        nom: g.alimentNomLibre,
        nb: g._count._all,
        calories: Math.round(g._sum.caloriesKcal ?? 0),
      }));
    }

    // caloriesPerDay → group par DATE(consommeLe)
    const rows = await this.prisma.plat.findMany({
      where: { utilisateurId, ...dateFilter },
      select: { consommeLe: true, caloriesTotalesKcal: true },
      orderBy: { consommeLe: 'asc' },
    });
    const byDay = new Map<string, number>();
    for (const r of rows) {
      const key = r.consommeLe.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + (r.caloriesTotalesKcal ?? 0));
    }
    return Array.from(byDay.entries()).map(([date, calories]) => ({
      date,
      calories: Math.round(calories),
    }));
  }
}
