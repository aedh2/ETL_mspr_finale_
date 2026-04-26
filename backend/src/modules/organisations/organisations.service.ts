import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateOrganisationDto, UpdateOrganisationDto } from './dto/upsert-organisation.dto';

@Injectable()
export class OrganisationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const orgs = await this.prisma.organisation.findMany({
      orderBy: { nom: 'asc' },
      include: { _count: { select: { utilisateurs: true } } },
    });
    return orgs.map((o) => ({
      id: o.organisationId,
      nom: o.nom,
      adresse: o.adresse,
      imagePath: o.imagePath,
      nbUtilisateurs: o._count.utilisateurs,
    }));
  }

  async byId(id: number) {
    const o = await this.prisma.organisation.findUnique({
      where: { organisationId: id },
      include: { _count: { select: { utilisateurs: true } } },
    });
    if (!o) throw new NotFoundException(`Organisation ${id} introuvable`);
    return {
      id: o.organisationId,
      nom: o.nom,
      adresse: o.adresse,
      imagePath: o.imagePath,
      nbUtilisateurs: o._count.utilisateurs,
    };
  }

  async create(dto: CreateOrganisationDto) {
    return this.prisma.organisation.create({ data: dto });
  }

  async update(id: number, dto: UpdateOrganisationDto) {
    return this.prisma.organisation.update({ where: { organisationId: id }, data: dto });
  }
}
