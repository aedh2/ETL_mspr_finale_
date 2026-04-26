import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ListExercicesQueryDto } from './dto/list-exercices.query.dto';
import {
  ExerciceDetailResponse,
  ExerciceResponse,
  mapExercice,
  mapExerciceDetail,
} from './mappers/exercice.mapper';

@Injectable()
export class ExercicesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: ListExercicesQueryDto): Promise<{ data: ExerciceResponse[]; total: number }> {
    const where: Prisma.ExerciceWhereInput = {
      ...(q.search && { nom: { contains: q.search } }),
      ...(q.bodyPart && { bodyPartPrincipale: q.bodyPart }),
      ...(q.equipement && { equipementPrincipal: q.equipement }),
      ...(q.muscle && { muscleCiblePrincipal: q.muscle }),
    };
    const orderBy: Prisma.ExerciceOrderByWithRelationInput = q.sortBy
      ? { [q.sortBy]: q.sortOrder }
      : { nom: 'asc' };

    const result = await paginate(this.prisma.exercice, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
    });
    return { data: result.data.map(mapExercice), total: result.total };
  }

  async byId(id: number): Promise<ExerciceDetailResponse> {
    const e = await this.prisma.exercice.findUnique({ where: { exerciceId: id } });
    if (!e) throw new NotFoundException(`Exercice ${id} introuvable`);
    return mapExerciceDetail(e);
  }

  async filters(): Promise<{ bodyParts: string[]; equipements: string[]; muscles: string[] }> {
    const [bodyParts, equipements, muscles] = await this.prisma.$transaction([
      this.prisma.exercice.findMany({
        where: { bodyPartPrincipale: { not: null } },
        select: { bodyPartPrincipale: true },
        distinct: ['bodyPartPrincipale'],
      }),
      this.prisma.exercice.findMany({
        where: { equipementPrincipal: { not: null } },
        select: { equipementPrincipal: true },
        distinct: ['equipementPrincipal'],
      }),
      this.prisma.exercice.findMany({
        where: { muscleCiblePrincipal: { not: null } },
        select: { muscleCiblePrincipal: true },
        distinct: ['muscleCiblePrincipal'],
      }),
    ]);
    return {
      bodyParts: bodyParts.map((b) => b.bodyPartPrincipale!).sort(),
      equipements: equipements.map((b) => b.equipementPrincipal!).sort(),
      muscles: muscles.map((b) => b.muscleCiblePrincipal!).sort(),
    };
  }
}
