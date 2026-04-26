import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

export interface SourceResponse {
  id: number;
  nom: string;
  typeSource: string;
  formatSource: string;
  actif: boolean;
  nbExecutions: number;
}

@Injectable()
export class SourcesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<SourceResponse[]> {
    const items = await this.prisma.sourceDonnees.findMany({
      orderBy: { nom: 'asc' },
      include: { _count: { select: { executions: true } } },
    });
    return items.map((s) => ({
      id: s.sourceId,
      nom: s.nom,
      typeSource: s.typeSource,
      formatSource: s.formatSource,
      actif: s.actif,
      nbExecutions: s._count.executions,
    }));
  }

  async toggle(id: number, actif: boolean): Promise<SourceResponse> {
    try {
      const updated = await this.prisma.sourceDonnees.update({
        where: { sourceId: id },
        data: { actif },
        include: { _count: { select: { executions: true } } },
      });
      return {
        id: updated.sourceId,
        nom: updated.nom,
        typeSource: updated.typeSource,
        formatSource: updated.formatSource,
        actif: updated.actif,
        nbExecutions: updated._count.executions,
      };
    } catch {
      throw new NotFoundException(`Source ${id} introuvable`);
    }
  }
}
