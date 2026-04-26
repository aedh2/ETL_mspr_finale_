import { ProgressionPhoto } from '@prisma/client';

export interface PhotoResponse {
  id: number;
  type: string;
  imagePath: string;
  priseLe: Date;
  objectifId: number | null;
}

export function mapPhoto(p: ProgressionPhoto): PhotoResponse {
  return {
    id: p.photoId,
    type: p.typePhoto,
    imagePath: p.imagePath,
    priseLe: p.priseLe,
    objectifId: p.objectifId,
  };
}
