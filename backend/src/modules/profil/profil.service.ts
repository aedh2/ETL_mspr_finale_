import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfilResponse, mapProfil } from './mappers/profil.mapper';

export interface DashboardKpis {
  poidsActuel: number | null;
  imcActuel: number | null;
  dureeSommeilMoyenne7j: number | null;
  caloriesBruleesSemaine: number;
  caloriesConsommeesSemaine: number;
  nbSeancesSemaine: number;
  nbPlatsSemaine: number;
  objectifActif: { id: number; type: string; dateDebut: Date } | null;
}

@Injectable()
export class ProfilService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: number): Promise<ProfilResponse> {
    const u = await this.prisma.utilisateur.findUnique({
      where: { utilisateurId: userId },
      include: { organisation: true },
    });
    if (!u) throw new NotFoundException(`Utilisateur ${userId} introuvable`);
    return mapProfil(u);
  }

  async updateProfile(userId: number, dto: UpdateProfileDto): Promise<ProfilResponse> {
    const updated = await this.prisma.utilisateur.update({
      where: { utilisateurId: userId },
      data: dto,
      include: { organisation: true },
    });
    return mapProfil(updated);
  }

  async dashboard(userId: number): Promise<DashboardKpis> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [latestBio, sleepRecent, seancesAgg, platsAgg, objectifActif] =
      await this.prisma.$transaction([
        this.prisma.mesureBiometrique.findFirst({
          where: { utilisateurId: userId },
          orderBy: { mesureLe: 'desc' },
          select: { poidsKg: true, imc: true },
        }),
        this.prisma.mesureSommeilSante.findMany({
          where: { utilisateurId: userId, mesureLe: { gte: sevenDaysAgo } },
          select: { dureeSommeilH: true },
        }),
        this.prisma.seanceEntrainement.aggregate({
          where: { utilisateurId: userId, dateSeance: { gte: sevenDaysAgo } },
          _count: { _all: true },
          _sum: { caloriesBruleesTotal: true },
        }),
        this.prisma.plat.aggregate({
          where: { utilisateurId: userId, consommeLe: { gte: sevenDaysAgo } },
          _count: { _all: true },
          _sum: { caloriesTotalesKcal: true },
        }),
        this.prisma.objectifUtilisateur.findFirst({
          where: { utilisateurId: userId, actifUnique: 1 },
          select: { objectifId: true, typeObjectif: true, dateDebut: true },
        }),
      ]);

    const sommeils = sleepRecent
      .map((s) => s.dureeSommeilH)
      .filter((v): v is number => v !== null);
    const dureeMoyenne =
      sommeils.length > 0
        ? Math.round((sommeils.reduce((a, b) => a + b, 0) / sommeils.length) * 100) / 100
        : null;

    return {
      poidsActuel: latestBio?.poidsKg ?? null,
      imcActuel: latestBio?.imc ?? null,
      dureeSommeilMoyenne7j: dureeMoyenne,
      caloriesBruleesSemaine: Math.round(seancesAgg._sum.caloriesBruleesTotal ?? 0),
      caloriesConsommeesSemaine: Math.round(platsAgg._sum.caloriesTotalesKcal ?? 0),
      nbSeancesSemaine: seancesAgg._count._all,
      nbPlatsSemaine: platsAgg._count._all,
      objectifActif: objectifActif
        ? {
            id: objectifActif.objectifId,
            type: objectifActif.typeObjectif,
            dateDebut: objectifActif.dateDebut,
          }
        : null,
    };
  }
}
