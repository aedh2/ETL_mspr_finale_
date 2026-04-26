import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

const SEANCE_SORT = ['dateSeance', 'caloriesBruleesTotal', 'dureeSeanceMin', 'typeEntrainement'] as const;
import { ListSeancesQueryDto } from './dto/list-seances.query.dto';
import {
  SeanceExerciceResponse,
  SeanceResponse,
  mapSeance,
  mapSeanceExercice,
} from './mappers/seance.mapper';

@Injectable()
export class SeancesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(utilisateurId: number, q: ListSeancesQueryDto) {
    const where: Prisma.SeanceEntrainementWhereInput = {
      utilisateurId,
      ...(q.dateFrom || q.dateTo ? { dateSeance: { gte: q.dateFrom, lte: q.dateTo } } : {}),
      ...(q.type ? { typeEntrainement: q.type } : {}),
      ...(q.caloriesMin !== undefined || q.caloriesMax !== undefined
        ? { caloriesBruleesTotal: { gte: q.caloriesMin, lte: q.caloriesMax } }
        : {}),
    };
    const orderBy = buildOrderBy(SEANCE_SORT, 'dateSeance', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.seanceEntrainement, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapSeance), total: result.total };
  }

  async byId(utilisateurId: number, seanceId: number): Promise<SeanceResponse> {
    const s = await this.prisma.seanceEntrainement.findFirst({
      where: { seanceId, utilisateurId },
    });
    if (!s) throw new NotFoundException(`Séance ${seanceId} introuvable`);
    return mapSeance(s);
  }

  async byIdAdmin(seanceId: number): Promise<SeanceResponse> {
    const s = await this.prisma.seanceEntrainement.findUnique({ where: { seanceId } });
    if (!s) throw new NotFoundException(`Séance ${seanceId} introuvable`);
    return mapSeance(s);
  }

  async exercices(utilisateurId: number, seanceId: number): Promise<SeanceExerciceResponse[]> {
    const s = await this.prisma.seanceEntrainement.findFirst({
      where: { seanceId, utilisateurId },
      select: { seanceId: true },
    });
    if (!s) throw new NotFoundException(`Séance ${seanceId} introuvable`);
    const lignes = await this.prisma.seanceExercice.findMany({
      where: { seanceId },
      orderBy: { ordreExercice: 'asc' },
      include: { exercice: true },
    });
    return lignes.map(mapSeanceExercice);
  }

  async kpis(utilisateurId: number) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [week, month, all] = await this.prisma.$transaction([
      this.prisma.seanceEntrainement.aggregate({
        where: { utilisateurId, dateSeance: { gte: sevenDaysAgo } },
        _count: { _all: true },
        _sum: { caloriesBruleesTotal: true, dureeSeanceMin: true },
      }),
      this.prisma.seanceEntrainement.aggregate({
        where: { utilisateurId, dateSeance: { gte: thirtyDaysAgo } },
        _count: { _all: true },
        _sum: { caloriesBruleesTotal: true },
      }),
      this.prisma.seanceEntrainement.aggregate({
        where: { utilisateurId },
        _count: { _all: true },
      }),
    ]);
    return {
      semaine: {
        nbSeances: week._count._all,
        caloriesBrulees: Math.round(week._sum.caloriesBruleesTotal ?? 0),
        dureeMin: Math.round(week._sum.dureeSeanceMin ?? 0),
      },
      mois: {
        nbSeances: month._count._all,
        caloriesBrulees: Math.round(month._sum.caloriesBruleesTotal ?? 0),
      },
      total: { nbSeances: all._count._all },
    };
  }

  async charts(utilisateurId: number, dateFrom?: Date, dateTo?: Date) {
    const grouped = await this.prisma.seanceEntrainement.groupBy({
      by: ['typeEntrainement'],
      where: {
        utilisateurId,
        ...(dateFrom || dateTo ? { dateSeance: { gte: dateFrom, lte: dateTo } } : {}),
      },
      _count: { _all: true },
      _sum: { caloriesBruleesTotal: true },
    });
    return {
      parType: grouped.map((g) => ({
        type: g.typeEntrainement,
        nb: g._count._all,
        calories: Math.round(g._sum.caloriesBruleesTotal ?? 0),
      })),
    };
  }
}
