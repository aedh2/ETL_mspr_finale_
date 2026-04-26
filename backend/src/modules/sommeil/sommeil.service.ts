import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

const SOMMEIL_SORT = ['mesureLe', 'dureeSommeilH', 'qualiteSommeilScore', 'stressScore'] as const;
import { SommeilMetric } from './dto/charts.query.dto';
import { ListSommeilQueryDto } from './dto/list-sommeil.query.dto';
import { SommeilResponse, mapSommeil } from './mappers/sommeil.mapper';

@Injectable()
export class SommeilService {
  constructor(private readonly prisma: PrismaService) {}

  async list(utilisateurId: number, q: ListSommeilQueryDto) {
    const where: Prisma.MesureSommeilSanteWhereInput = {
      utilisateurId,
      ...(q.dateFrom || q.dateTo
        ? { mesureLe: { gte: q.dateFrom, lte: q.dateTo } }
        : {}),
    };
    const orderBy = buildOrderBy(SOMMEIL_SORT, 'mesureLe', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.mesureSommeilSante, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapSommeil), total: result.total };
  }

  async latest(utilisateurId: number): Promise<SommeilResponse> {
    const m = await this.prisma.mesureSommeilSante.findFirst({
      where: { utilisateurId },
      orderBy: { mesureLe: 'desc' },
    });
    if (!m) throw new NotFoundException('Aucune mesure sommeil');
    return mapSommeil(m);
  }

  async chart(
    utilisateurId: number,
    metric: SommeilMetric,
    dateFrom?: Date,
    dateTo?: Date,
  ): Promise<{ labels: Date[]; series: (number | null)[] }> {
    const fieldMap: Record<SommeilMetric, keyof Prisma.MesureSommeilSanteSelect> = {
      duration: 'dureeSommeilH',
      quality: 'qualiteSommeilScore',
      stress: 'stressScore',
      steps: 'pasJour',
      heartRate: 'frequenceCardiaqueBpm',
    };
    const field = fieldMap[metric];
    const rows = await this.prisma.mesureSommeilSante.findMany({
      where: {
        utilisateurId,
        ...(dateFrom || dateTo ? { mesureLe: { gte: dateFrom, lte: dateTo } } : {}),
      },
      orderBy: { mesureLe: 'asc' },
      select: { mesureLe: true, [field]: true } as Prisma.MesureSommeilSanteSelect,
    });
    return {
      labels: rows.map((r) => r.mesureLe!),
      series: rows.map((r) => (r as unknown as Record<string, number | null>)[field as string] ?? null),
    };
  }
}
