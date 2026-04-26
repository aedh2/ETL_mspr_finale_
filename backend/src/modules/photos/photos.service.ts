import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { PhotoResponse, mapPhoto } from './mappers/photo.mapper';

@Injectable()
export class PhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(utilisateurId: number): Promise<PhotoResponse[]> {
    const items = await this.prisma.progressionPhoto.findMany({
      where: { utilisateurId },
      orderBy: { priseLe: 'desc' },
    });
    return items.map(mapPhoto);
  }
}
