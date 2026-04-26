import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class SourcesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.sourceDonnees.findMany({
      orderBy: { nom: 'asc' },
      include: { _count: { select: { executions: true } } },
    });
  }

  toggle(id: number, actif: boolean) {
    return this.prisma.sourceDonnees.update({ where: { sourceId: id }, data: { actif } });
  }
}
