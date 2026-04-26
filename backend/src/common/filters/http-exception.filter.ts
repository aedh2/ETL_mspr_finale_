import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Response } from 'express';

interface ErrorBody {
  statusCode: number;
  message: string;
  errors?: Record<string, string>;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const body = this.buildBody(exception);
    if (body.statusCode >= 500) {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    res.status(body.statusCode).json(body);
  }

  private buildBody(exception: unknown): ErrorBody {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const resp = exception.getResponse();
      if (typeof resp === 'string') {
        return { statusCode: status, message: resp };
      }
      const r = resp as { message?: string | string[]; errors?: Record<string, string> };
      if (Array.isArray(r.message)) {
        return {
          statusCode: status,
          message: 'Paramètres invalides',
          errors: this.classValidatorMessagesToErrors(r.message),
        };
      }
      return {
        statusCode: status,
        message: r.message ?? exception.message,
        errors: r.errors,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.mapPrismaError(exception);
    }

    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Erreur interne' };
  }

  private classValidatorMessagesToErrors(messages: string[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const m of messages) {
      const match = m.match(/^([a-zA-Z_][a-zA-Z0-9_]*)/);
      const field = match ? match[1] : '_';
      if (!out[field]) out[field] = m;
    }
    return out;
  }

  private mapPrismaError(e: Prisma.PrismaClientKnownRequestError): ErrorBody {
    switch (e.code) {
      case 'P2002': {
        const target = (e.meta?.target as string[] | undefined) ?? [];
        const errors: Record<string, string> = {};
        for (const f of target) errors[f] = 'Doit être unique';
        return { statusCode: HttpStatus.CONFLICT, message: "Conflit d'unicité", errors };
      }
      case 'P2025':
        return { statusCode: HttpStatus.NOT_FOUND, message: 'Ressource introuvable' };
      case 'P2003':
        return { statusCode: HttpStatus.BAD_REQUEST, message: 'Référence invalide (clé étrangère)' };
      default:
        return { statusCode: HttpStatus.BAD_REQUEST, message: `Erreur Prisma ${e.code}` };
    }
  }
}
