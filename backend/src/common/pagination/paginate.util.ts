/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrismaService } from '../prisma/prisma.service';
import { PaginatedResult } from './paginated-result';

export interface PaginateArgs<W = any, O = any> {
  where?: W;
  orderBy?: O;
  page: number;
  pageSize: number;
  select?: any;
  include?: any;
}

interface PrismaDelegate {
  findMany: (args: any) => any;
  count: (args: any) => any;
}

/**
 * Pagination offset standard. Atomique via $transaction.
 * Renvoie { data, total } — le ResponseEnvelopeInterceptor enrobera en { data, meta, filters }.
 */
export async function paginate<T = any, W = any, O = any>(
  delegate: PrismaDelegate,
  prisma: PrismaService,
  args: PaginateArgs<W, O>,
): Promise<PaginatedResult<T>> {
  const skip = (args.page - 1) * args.pageSize;
  const findArgs: Record<string, any> = {
    where: args.where,
    orderBy: args.orderBy,
    skip,
    take: args.pageSize,
  };
  if (args.select) findArgs.select = args.select;
  if (args.include) findArgs.include = args.include;

  const [data, total] = (await prisma.$transaction([
    delegate.findMany(findArgs),
    delegate.count({ where: args.where }),
  ])) as [T[], number];
  return { data, total };
}
