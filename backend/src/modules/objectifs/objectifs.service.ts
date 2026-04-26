import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ObjectifResponse, mapObjectif } from './mappers/objectif.mapper';

@Injectable()
export class ObjectifsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(utilisateurId: number): Promise<ObjectifResponse[]> {
    const items = await this.prisma.objectifUtilisateur.findMany({
      where: { utilisateurId },
      orderBy: { dateDebut: 'desc' },
    });
    return items.map(mapObjectif);
  }

  async actif(utilisateurId: number): Promise<ObjectifResponse> {
    const o = await this.prisma.objectifUtilisateur.findFirst({
      where: { utilisateurId, actifUnique: 1 },
    });
    if (!o) throw new NotFoundException('Aucun objectif actif');
    return mapObjectif(o);
  }
}
