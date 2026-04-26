import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUserPayload } from './current-user.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserPayload => {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (!req.user) {
      throw new Error('CurrentUser used on a route without auth — JwtAuthGuard should have rejected.');
    }
    return req.user;
  },
);
