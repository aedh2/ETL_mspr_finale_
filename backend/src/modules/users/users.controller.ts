import { Body, Controller, Get, Param, ParseIntPipe, Patch, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { UpdateProfileDto } from '../profil/dto/update-profile.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { PatchStatutDto } from './dto/patch-statut.dto';
import { UsersService } from './users.service';

@ApiTags('admin-users')
@Roles(ADMIN_ROLES)
@Controller('admin/utilisateurs')
export class UsersController {
  constructor(private readonly svc: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Liste paginée des utilisateurs (filtres role/statut/orga/search)' })
  list(@Query() q: ListUsersQueryDto) {
    return this.svc.list(q);
  }

  @Get(':id')
  byId(@Param('id', ParseIntPipe) id: number) {
    return this.svc.byId(id);
  }

  @Get(':id/resume')
  @ApiOperation({ summary: 'Vue 360° utilisateur (profil + dernières mesures + compteurs)' })
  resume(@Param('id', ParseIntPipe) id: number) {
    return this.svc.resume(id);
  }

  @Patch(':id/statut')
  patchStatut(@Param('id', ParseIntPipe) id: number, @Body() dto: PatchStatutDto) {
    return this.svc.patchStatut(id, dto);
  }

  @Put(':id')
  @ApiOperation({ summary: "Mise à jour du profil d'un utilisateur (admin)" })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProfileDto) {
    return this.svc.update(id, dto);
  }
}
