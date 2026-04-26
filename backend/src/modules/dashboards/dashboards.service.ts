import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class DashboardsService {
  constructor(private readonly prisma: PrismaService) {}

  async adminDashboard() {
    const [
      nbUsers,
      nbSeances,
      nbPlats,
      nbBiometrie,
      nbExecutions,
      nbControles,
      nbControlesErreur,
    ] = await this.prisma.$transaction([
      this.prisma.utilisateur.count(),
      this.prisma.seanceEntrainement.count(),
      this.prisma.plat.count(),
      this.prisma.mesureBiometrique.count(),
      this.prisma.executionEtl.count(),
      this.prisma.controleQualiteDonnee.count(),
      this.prisma.controleQualiteDonnee.count({
        where: { niveau: { in: ['ERREUR', 'BLOQUANT'] } },
      }),
    ]);
    const tauxQualite =
      nbControles > 0
        ? Math.round((1 - nbControlesErreur / nbControles) * 10000) / 100
        : 100;
    return {
      kpis: {
        nbUsers,
        nbSeances,
        nbPlats,
        nbBiometrie,
        nbExecutions,
        tauxQualiteGlobal: tauxQualite,
      },
    };
  }

  async superAdminDashboard() {
    const [orgs, sources, totalUsers, totalControles] = await this.prisma.$transaction([
      this.prisma.organisation.count(),
      this.prisma.sourceDonnees.count(),
      this.prisma.utilisateur.count(),
      this.prisma.controleQualiteDonnee.count(),
    ]);
    const usersByOrg = await this.prisma.$queryRaw<{ organisation: string | null; nb: bigint }[]>`
      SELECT o.nom AS organisation, COUNT(u.utilisateur_id) AS nb
      FROM utilisateur u
      LEFT JOIN organisation o ON o.organisation_id = u.organisation_id
      GROUP BY o.nom
      ORDER BY nb DESC
    `;
    return {
      kpis: { nbOrganisations: orgs, nbSources: sources, totalUsers, totalControles },
      usersParOrganisation: usersByOrg.map((r) => ({
        organisation: r.organisation,
        nb: Number(r.nb),
      })),
    };
  }

  async monitoringEtl() {
    const failed = await this.prisma.executionEtl.findMany({
      where: { statut: { in: ['ECHEC', 'PARTIEL'] } },
      orderBy: { demarreLe: 'desc' },
      take: 20,
      include: { source: true },
    });
    const blockedLots = await this.prisma.lotDonnees.findMany({
      where: { statut: { in: ['EN_ATTENTE', 'EN_COURS'] } },
      orderBy: { creeLe: 'desc' },
      take: 20,
      include: { execution: { include: { source: true } } },
    });
    return { executionsEnEchec: failed, lotsBloques: blockedLots };
  }

  async monitoringQualite() {
    const topRegles = await this.prisma.controleQualiteDonnee.groupBy({
      by: ['regleId', 'codeControle'],
      _count: { _all: true },
      orderBy: { _count: { regleId: 'desc' } },
      take: 10,
    });
    const tauxRejetParSource = await this.prisma.$queryRaw<
      { source: string | null; total: bigint; rejets: bigint }[]
    >`
      SELECT s.nom AS source,
             COUNT(*) AS total,
             SUM(CASE WHEN c.decision_finale = 'REJETE' THEN 1 ELSE 0 END) AS rejets
      FROM controle_qualite_donnee c
      JOIN execution_etl e ON e.execution_id = c.execution_id
      LEFT JOIN source_donnees s ON s.source_id = e.source_id
      GROUP BY s.nom
    `;
    return {
      topReglesCassees: topRegles.map((r) => ({
        regleId: r.regleId,
        code: r.codeControle,
        nb: r._count._all,
      })),
      tauxRejetParSource: tauxRejetParSource.map((r) => ({
        source: r.source,
        total: Number(r.total),
        rejets: Number(r.rejets),
        tauxRejet:
          Number(r.total) > 0
            ? Math.round((Number(r.rejets) / Number(r.total)) * 10000) / 100
            : 0,
      })),
    };
  }
}
