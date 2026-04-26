import { Reflector } from '@nestjs/core';

/** Marque une route comme publique (court-circuite JwtAuthGuard). */
export const Public = Reflector.createDecorator<true>();
