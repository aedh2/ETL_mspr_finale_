import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

const BIOMETRIE_SORT = ['mesureLe', 'poidsKg', 'imc', 'bpmRepos'] as const;
import { ListBiometrieQueryDto } from './dto/list-biometrie.query.dto';
import { BiometrieMetric } from './dto/charts.query.dto';
import { BiometrieResponse, mapBiometrie } from './mappers/biometrie.mapper';

@Injectable()
export class BiometrieService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    utilisateurId: number,
    q: ListBiometrieQueryDto,
  ): Promise<{ data: BiometrieResponse[]; total: number }> {
    const where: Prisma.MesureBiometriqueWhereInput = {
      utilisateurId,
      ...(q.dateFrom || q.dateTo
        ? { mesureLe: { gte: q.dateFrom, lte: q.dateTo } }
        : {}),
    };
    const orderBy = buildOrderBy(BIOMETRIE_SORT, 'mesureLe', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.mesureBiometrique, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapBiometrie), total: result.total };
  }

  async latest(utilisateurId: number): Promise<BiometrieResponse> {
    const m = await this.prisma.mesureBiometrique.findFirst({
      where: { utilisateurId },
      orderBy: { mesureLe: 'desc' },
    });
    if (!m) throw new NotFoundException('Aucune mesure biométrique');
    return mapBiometrie(m);
  }

  async chart(
    utilisateurId: number,
    metric: BiometrieMetric,
    dateFrom?: Date,
    dateTo?: Date,
  ): Promise<{ labels: Date[]; series: (number | null)[] }> {
    const fieldMap: Record<BiometrieMetric, keyof Prisma.MesureBiometriqueSelect> = {
      weight: 'poidsKg',
      bmi: 'imc',
      bodyFat: 'tauxMasseGrasse',
      heartRate: 'bpmRepos',
      hydration: 'eauL',
    };
    const field = fieldMap[metric];
    const rows = await this.prisma.mesureBiometrique.findMany({
      where: {
        utilisateurId,
        ...(dateFrom || dateTo ? { mesureLe: { gte: dateFrom, lte: dateTo } } : {}),
      },
      orderBy: { mesureLe: 'asc' },
      select: { mesureLe: true, [field]: true } as Prisma.MesureBiometriqueSelect,
    });
    return {
      labels: rows.map((r) => r.mesureLe!),
      series: rows.map((r) => (r as unknown as Record<string, number | null>)[field as string] ?? null),
    };
  }
}
