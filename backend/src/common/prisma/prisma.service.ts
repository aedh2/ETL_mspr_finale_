import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);

  /**
   * Connexion lazy : Prisma se connecte au premier query.
   * On tente $connect ici en best-effort pour échouer vite si le DSN est faux,
   * mais on n'empêche pas le boot si la DB est temporairement indisponible.
   */
  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
    } catch (e) {
      this.logger.warn(
        `Prisma initial $connect failed (${(e as Error).message}). Continuing — connection will be retried on first query.`,
      );
    }
  }
}
