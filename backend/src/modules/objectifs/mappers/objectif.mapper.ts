import { ObjectifUtilisateur } from '@prisma/client';

export interface ObjectifResponse {
  id: number;
  type: string;
  dateDebut: Date;
  dateFin: Date | null;
  actif: boolean;
  commentaire: string | null;
  creeLe: Date;
}

export function mapObjectif(o: ObjectifUtilisateur): ObjectifResponse {
  return {
    id: o.objectifId,
    type: o.typeObjectif,
    dateDebut: o.dateDebut,
    dateFin: o.dateFin,
    actif: o.actifUnique === 1,
    commentaire: o.commentaire,
    creeLe: o.creeLe,
  };
}
