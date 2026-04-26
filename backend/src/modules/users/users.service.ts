import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';

import { UpdateProfileDto } from '../profil/dto/update-profile.dto';
import { mapProfil } from '../profil/mappers/profil.mapper';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { PatchStatutDto } from './dto/patch-statut.dto';

const USER_SORT = ['creeLe', 'email', 'nomUtilisateur', 'role', 'statut'] as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: ListUsersQueryDto) {
    const where: Prisma.UtilisateurWhereInput = {
      ...(q.role && { role: q.role }),
      ...(q.statut && { statut: q.statut }),
      ...(q.organisationId && { organisationId: q.organisationId }),
      ...(q.search && {
        OR: [
          { email: { contains: q.search } },
          { nomUtilisateur: { contains: q.search } },
          { nom: { contains: q.search } },
          { prenom: { contains: q.search } },
        ],
      }),
    };
    const orderBy = buildOrderBy(USER_SORT, 'creeLe', q.sortBy, q.sortOrder);

    const result = await paginate(this.prisma.utilisateur, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { organisation: true },
    });
    return {
      data: result.data.map((u: any) => mapProfil(u)),
      total: result.total,
    };
  }

  async byId(id: number) {
    const u = await this.prisma.utilisateur.findUnique({
      where: { utilisateurId: id },
      include: { organisation: true },
    });
    if (!u) throw new NotFoundException(`Utilisateur ${id} introuvable`);
    return mapProfil(u);
  }

  async resume(id: number) {
    const [u, biometrie, sommeil, nbSeances, nbPlats, nbPhotos, objectifActif] =
      await this.prisma.$transaction([
        this.prisma.utilisateur.findUnique({
          where: { utilisateurId: id },
          include: { organisation: true },
        }),
        this.prisma.mesureBiometrique.findFirst({
          where: { utilisateurId: id },
          orderBy: { mesureLe: 'desc' },
        }),
        this.prisma.mesureSommeilSante.findFirst({
          where: { utilisateurId: id },
          orderBy: { mesureLe: 'desc' },
        }),
        this.prisma.seanceEntrainement.count({ where: { utilisateurId: id } }),
        this.prisma.plat.count({ where: { utilisateurId: id } }),
        this.prisma.progressionPhoto.count({ where: { utilisateurId: id } }),
        this.prisma.objectifUtilisateur.findFirst({
          where: { utilisateurId: id, actifUnique: 1 },
        }),
      ]);
    if (!u) throw new NotFoundException(`Utilisateur ${id} introuvable`);
    return {
      profil: mapProfil(u),
      derniereBiometrie: biometrie,
      dernierSommeil: sommeil,
      compteurs: { seances: nbSeances, plats: nbPlats, photos: nbPhotos },
      objectifActif,
    };
  }

  async patchStatut(id: number, dto: PatchStatutDto) {
    const updated = await this.prisma.utilisateur.update({
      where: { utilisateurId: id },
      data: { statut: dto.statut },
      include: { organisation: true },
    });
    return mapProfil(updated);
  }

  async update(id: number, dto: UpdateProfileDto) {
    const updated = await this.prisma.utilisateur.update({
      where: { utilisateurId: id },
      data: dto,
      include: { organisation: true },
    });
    return mapProfil(updated);
  }
}
