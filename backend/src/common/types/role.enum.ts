export enum Role {
  UTILISATEUR = 'UTILISATEUR',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export const ALL_ROLES: Role[] = [Role.UTILISATEUR, Role.ADMIN, Role.SUPER_ADMIN];
export const ADMIN_ROLES: Role[] = [Role.ADMIN, Role.SUPER_ADMIN];
