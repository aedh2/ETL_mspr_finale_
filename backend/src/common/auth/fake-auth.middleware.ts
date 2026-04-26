import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { Role } from '../types/role.enum';

/**
 * Stub d'authentification : lit X-User-Id et X-Role et injecte req.user.
 * À remplacer par une stratégie Passport-JWT le jour J — sans toucher aux guards.
 */
@Injectable()
export class FakeAuthMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    const idHeader = req.header('X-User-Id');
    const roleHeader = req.header('X-Role');

    if (!idHeader) {
      req.user = null;
      return next();
    }

    const id = Number.parseInt(idHeader, 10);
    if (Number.isNaN(id) || id <= 0) {
      req.user = null;
      return next();
    }

    const role = isValidRole(roleHeader) ? (roleHeader as Role) : Role.UTILISATEUR;
    req.user = { id, role };
    next();
  }
}

function isValidRole(value: string | undefined): boolean {
  return value === Role.UTILISATEUR || value === Role.ADMIN || value === Role.SUPER_ADMIN;
}
