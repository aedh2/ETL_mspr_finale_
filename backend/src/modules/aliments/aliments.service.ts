import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

const ALIMENT_SORT = ['nom', 'categorie', 'caloriesKcal', 'proteinesG'] as const;
import { ListAlimentsQueryDto } from './dto/list-aliments.query.dto';
import { CreateAlimentDto, UpdateAlimentDto } from './dto/upsert-aliment.dto';
import { AlimentResponse, mapAliment } from './mappers/aliment.mapper';

@Injectable()
export class AlimentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: ListAlimentsQueryDto): Promise<{ data: AlimentResponse[]; total: number }> {
    const where: Prisma.AlimentWhereInput = {
      ...(q.search && { nom: { contains: q.search } }),
      ...(q.categorie && { categorie: q.categorie }),
    };
    const orderBy = buildOrderBy(ALIMENT_SORT, 'nom', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.aliment, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapAliment), total: result.total };
  }

  async byId(id: number): Promise<AlimentResponse> {
    const a = await this.prisma.aliment.findUnique({ where: { alimentId: id } });
    if (!a) throw new NotFoundException(`Aliment ${id} introuvable`);
    return mapAliment(a);
  }

  async create(dto: CreateAlimentDto): Promise<AlimentResponse> {
    const created = await this.prisma.aliment.create({ data: dto });
    return mapAliment(created);
  }

  async update(id: number, dto: UpdateAlimentDto): Promise<AlimentResponse> {
    const updated = await this.prisma.aliment.update({
      where: { alimentId: id },
      data: dto,
    });
    return mapAliment(updated);
  }

  async remove(id: number): Promise<{ deleted: true }> {
    await this.prisma.aliment.delete({ where: { alimentId: id } });
    return { deleted: true };
  }
}
