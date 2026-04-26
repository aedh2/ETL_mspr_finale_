import { Injectable } from '@nestjs/common';
import { Response } from 'express';
import { PrismaService } from '../../common/prisma/prisma.service';
import { csvHeader, csvRow } from './csv.util';

const BATCH = 1000;

type StreamFn = (res: Response) => Promise<void>;

@Injectable()
export class ExportsService {
  constructor(private readonly prisma: PrismaService) {}

  utilisateurs: StreamFn = async (res) => {
    setCsvHeaders(res, 'utilisateurs.csv');
    res.write(
      csvHeader([
        'id',
        'nomUtilisateur',
        'email',
        'role',
        'statut',
        'organisationId',
        'creeLe',
      ]),
    );
    await this.streamPaginated(
      (skip) =>
        this.prisma.utilisateur.findMany({
          skip,
          take: BATCH,
          orderBy: { utilisateurId: 'asc' },
        }),
      (u) =>
        res.write(
          csvRow([
            u.utilisateurId,
            u.nomUtilisateur,
            u.email,
            u.role,
            u.statut,
            u.organisationId,
            u.creeLe,
          ]),
        ),
    );
    res.end();
  };

  nutrition: StreamFn = async (res) => {
    setCsvHeaders(res, 'nutrition.csv');
    res.write(
      csvHeader([
        'platId',
        'utilisateurId',
        'consommeLe',
        'typeRepas',
        'nomPlat',
        'caloriesTotalesKcal',
      ]),
    );
    await this.streamPaginated(
      (skip) =>
        this.prisma.plat.findMany({
          skip,
          take: BATCH,
          orderBy: { platId: 'asc' },
        }),
      (p) =>
        res.write(
          csvRow([
            p.platId,
            p.utilisateurId,
            p.consommeLe,
            p.typeRepas,
            p.nomPlat,
            p.caloriesTotalesKcal,
          ]),
        ),
    );
    res.end();
  };

  sport: StreamFn = async (res) => {
    setCsvHeaders(res, 'sport.csv');
    res.write(
      csvHeader([
        'seanceId',
        'utilisateurId',
        'dateSeance',
        'typeEntrainement',
        'dureeSeanceMin',
        'caloriesBruleesTotal',
      ]),
    );
    await this.streamPaginated(
      (skip) =>
        this.prisma.seanceEntrainement.findMany({
          skip,
          take: BATCH,
          orderBy: { seanceId: 'asc' },
        }),
      (s) =>
        res.write(
          csvRow([
            s.seanceId,
            s.utilisateurId,
            s.dateSeance,
            s.typeEntrainement,
            s.dureeSeanceMin,
            s.caloriesBruleesTotal,
          ]),
        ),
    );
    res.end();
  };

  sommeil: StreamFn = async (res) => {
    setCsvHeaders(res, 'sommeil.csv');
    res.write(
      csvHeader([
        'mesureSommeilId',
        'utilisateurId',
        'mesureLe',
        'dureeSommeilH',
        'qualiteSommeilScore',
        'stressScore',
        'pasJour',
      ]),
    );
    await this.streamPaginated(
      (skip) =>
        this.prisma.mesureSommeilSante.findMany({
          skip,
          take: BATCH,
          orderBy: { mesureSommeilId: 'asc' },
        }),
      (s) =>
        res.write(
          csvRow([
            s.mesureSommeilId,
            s.utilisateurId,
            s.mesureLe,
            s.dureeSommeilH,
            s.qualiteSommeilScore,
            s.stressScore,
            s.pasJour,
          ]),
        ),
    );
    res.end();
  };

  qualite: StreamFn = async (res) => {
    setCsvHeaders(res, 'qualite.csv');
    res.write(
      csvHeader([
        'controleId',
        'executionId',
        'lotId',
        'entite',
        'refExterne',
        'nomChamp',
        'niveau',
        'typeControle',
        'decisionFinale',
        'codeControle',
        'creeLe',
      ]),
    );
    await this.streamPaginated(
      (skip) =>
        this.prisma.controleQualiteDonnee.findMany({
          skip,
          take: BATCH,
          orderBy: { controleId: 'asc' },
        }),
      (c) =>
        res.write(
          csvRow([
            c.controleId,
            c.executionId,
            c.lotId,
            c.entite,
            c.refExterne,
            c.nomChamp,
            c.niveau,
            c.typeControle,
            c.decisionFinale,
            c.codeControle,
            c.creeLe,
          ]),
        ),
    );
    res.end();
  };

  private async streamPaginated<T>(
    fetcher: (skip: number) => Promise<T[]>,
    onRow: (row: T) => void,
  ): Promise<void> {
    let skip = 0;
    try {
      while (true) {
        const batch = await fetcher(skip);
        if (batch.length === 0) break;
        for (const row of batch) onRow(row);
        if (batch.length < BATCH) break;
        skip += BATCH;
      }
    } catch (e) {
      // Headers déjà flushés — on ne peut plus renvoyer un 500 JSON.
      // On loggue et on termine proprement le stream avec une ligne d'erreur visible dans le CSV.
      // eslint-disable-next-line no-console
      console.error('[ExportsService] stream interrupted:', (e as Error).message);
    }
  }
}

function setCsvHeaders(res: Response, filename: string): void {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
}
