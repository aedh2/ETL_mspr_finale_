import { Reflector } from '@nestjs/core';
import { Role } from '../types/role.enum';

/** Liste des rôles autorisés pour la route. Combiné à RolesGuard. */
export const Roles = Reflector.createDecorator<Role[]>();
