import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { paginate } from '../../common/pagination/paginate.util';
import { buildOrderBy } from '../../common/pagination/sort.util';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  ControleResponse,
  RegleResponse,
  mapControle,
  mapExecution,
  mapLot,
  mapRegle,
} from '../etl/mappers/etl.mapper';
import { QualiteMetric } from './dto/charts.query.dto';
import { ListControlesQueryDto } from './dto/list-controles.query.dto';

const CTRL_SORT = ['creeLe', 'niveau', 'decisionFinale', 'entite'] as const;

@Injectable()
export class QualiteService {
  constructor(private readonly prisma: PrismaService) {}

  async listControles(q: ListControlesQueryDto) {
    const where: Prisma.ControleQualiteDonneeWhereInput = {
      ...(q.niveau && { niveau: q.niveau }),
      ...(q.typeControle && { typeControle: q.typeControle }),
      ...(q.decisionFinale && { decisionFinale: q.decisionFinale }),
      ...(q.etapePipeline && { etapePipeline: q.etapePipeline }),
      ...(q.entite && { entite: q.entite }),
      ...(q.lotId && { lotId: q.lotId }),
      ...(q.regleId && { regleId: q.regleId }),
      ...(q.dateFrom || q.dateTo ? { creeLe: { gte: q.dateFrom, lte: q.dateTo } } : {}),
    };
    const orderBy = buildOrderBy(CTRL_SORT, 'creeLe', q.sortBy, q.sortOrder);
    const result = await paginate(this.prisma.controleQualiteDonnee, this.prisma, {
      where,
      orderBy,
      page: q.page,
      pageSize: q.pageSize,
      include: { regle: true, lot: true, execution: { include: { source: true } } },
    });
    return { data: result.data.map((c: any) => mapControle(c)), total: result.total };
  }

  async controleById(id: number): Promise<ControleResponse & { lot: ReturnType<typeof mapLot> | null; execution: ReturnType<typeof mapExecution> | null }> {
    const c = await this.prisma.controleQualiteDonnee.findUnique({
      where: { controleId: id },
      include: { regle: true, lot: { include: { execution: { include: { source: true } } } }, execution: { include: { source: true } } },
    });
    if (!c) throw new NotFoundException(`Contrôle ${id} introuvable`);
    return {
      ...mapControle(c),
      lot: c.lot ? mapLot(c.lot) : null,
      execution: c.execution ? mapExecution(c.execution) : null,
    };
  }

  async kpis() {
    const [totalControles, totalErreurs, totalAvertissements, totalRejetes, totalAcceptes] =
      await this.prisma.$transaction([
        this.prisma.controleQualiteDonnee.count(),
        this.prisma.controleQualiteDonnee.count({ where: { niveau: 'ERREUR' } }),
        this.prisma.controleQualiteDonnee.count({ where: { niveau: 'AVERTISSEMENT' } }),
        this.prisma.controleQualiteDonnee.count({ where: { decisionFinale: 'REJETE' } }),
        this.prisma.controleQualiteDonnee.count({ where: { decisionFinale: 'ACCEPTE' } }),
      ]);
    const tauxAcceptation =
      totalControles > 0 ? Math.round((totalAcceptes / totalControles) * 10000) / 100 : 0;
    return { totalControles, totalErreurs, totalAvertissements, totalRejetes, totalAcceptes, tauxAcceptation };
  }

  async charts(metric: QualiteMetric, dateFrom?: Date, dateTo?: Date) {
    const dateFilter = dateFrom || dateTo ? { creeLe: { gte: dateFrom, lte: dateTo } } : {};

    switch (metric) {
      case 'levels': {
        const g = await this.prisma.controleQualiteDonnee.groupBy({
          by: ['niveau'],
          where: dateFilter,
          _count: { _all: true },
        });
        return g.map((x) => ({ niveau: x.niveau, nb: x._count._all }));
      }
      case 'decisions': {
        const g = await this.prisma.controleQualiteDonnee.groupBy({
          by: ['decisionFinale'],
          where: dateFilter,
          _count: { _all: true },
        });
        return g.map((x) => ({ decision: x.decisionFinale, nb: x._count._all }));
      }
      case 'top-rules': {
        const g = await this.prisma.controleQualiteDonnee.groupBy({
          by: ['regleId', 'codeControle'],
          where: dateFilter,
          _count: { _all: true },
          orderBy: { _count: { regleId: 'desc' } },
          take: 10,
        });
        return g.map((x) => ({ regleId: x.regleId, code: x.codeControle, nb: x._count._all }));
      }
      case 'top-fields': {
        const g = await this.prisma.controleQualiteDonnee.groupBy({
          by: ['nomChamp'],
          where: { ...dateFilter, nomChamp: { not: null } },
          _count: { _all: true },
          orderBy: { _count: { nomChamp: 'desc' } },
          take: 10,
        });
        return g.map((x) => ({ champ: x.nomChamp, nb: x._count._all }));
      }
      case 'by-source': {
        const rows = await this.prisma.$queryRaw<{ source: string; nb: bigint }[]>`
          SELECT s.nom AS source, COUNT(*) AS nb
          FROM controle_qualite_donnee c
          JOIN execution_etl e ON e.execution_id = c.execution_id
          LEFT JOIN source_donnees s ON s.source_id = e.source_id
          GROUP BY s.nom
          ORDER BY nb DESC
        `;
        return rows.map((r) => ({ source: r.source, nb: Number(r.nb) }));
      }
      case 'by-lot': {
        const g = await this.prisma.controleQualiteDonnee.groupBy({
          by: ['lotId'],
          where: { ...dateFilter, lotId: { not: null } },
          _count: { _all: true },
          orderBy: { _count: { lotId: 'desc' } },
          take: 10,
        });
        return g.map((x) => ({ lotId: x.lotId, nb: x._count._all }));
      }
      case 'timeline': {
        const rows = await this.prisma.$queryRaw<{ jour: Date; nb: bigint }[]>`
          SELECT DATE(cree_le) AS jour, COUNT(*) AS nb
          FROM controle_qualite_donnee
          GROUP BY DATE(cree_le)
          ORDER BY jour ASC
        `;
        return rows.map((r) => ({ date: r.jour, nb: Number(r.nb) }));
      }
    }
  }

  // ---- Règles qualité (CRUD léger) ----------------------------------
  async listRegles(): Promise<RegleResponse[]> {
    const items = await this.prisma.regleQualite.findMany({
      orderBy: [{ entite: 'asc' }, { codeRegle: 'asc' }],
    });
    return items.map(mapRegle);
  }

  async regleById(id: number): Promise<RegleResponse> {
    const r = await this.prisma.regleQualite.findUnique({ where: { regleId: id } });
    if (!r) throw new NotFoundException(`Règle ${id} introuvable`);
    return mapRegle(r);
  }

  async toggleRegle(id: number, actif: boolean): Promise<RegleResponse> {
    const updated = await this.prisma.regleQualite.update({
      where: { regleId: id },
      data: { actif },
    });
    return mapRegle(updated);
  }
}
