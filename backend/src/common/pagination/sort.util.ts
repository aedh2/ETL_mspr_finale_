import { BadRequestException } from '@nestjs/common';

/**
 * Construit un objet orderBy Prisma à partir d'une whitelist par module.
 * Refuse en 400 si sortBy n'est pas dans la liste.
 */
export function buildOrderBy<TField extends string>(
  allowed: readonly TField[],
  defaultField: TField,
  sortBy: string | undefined,
  sortOrder: 'asc' | 'desc',
): Record<TField, 'asc' | 'desc'> {
  if (!sortBy) return { [defaultField]: sortOrder } as Record<TField, 'asc' | 'desc'>;
  if (!(allowed as readonly string[]).includes(sortBy)) {
    throw new BadRequestException({
      message: 'Paramètres invalides',
      errors: { sortBy: `Champ non autorisé. Valeurs acceptées: ${allowed.join(', ')}` },
    });
  }
  return { [sortBy as TField]: sortOrder } as Record<TField, 'asc' | 'desc'>;
}
