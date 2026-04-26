import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, ALL_ROLES } from '../../common/types/role.enum';
import { BiometrieService } from './biometrie.service';
import { BiometrieChartsQueryDto } from './dto/charts.query.dto';
import { ListBiometrieQueryDto } from './dto/list-biometrie.query.dto';

@ApiTags('biometrie')
@Controller()
export class BiometrieController {
  constructor(private readonly svc: BiometrieService) {}

  @Roles(ALL_ROLES)
  @Get('me/mesures-biometriques')
  @ApiOperation({ summary: 'Mes mesures biométriques (paginé)' })
  mine(@CurrentUser() u: CurrentUserPayload, @Query() q: ListBiometrieQueryDto) {
    return this.svc.list(u.id, q);
  }

  @Roles(ALL_ROLES)
  @Get('me/mesures-biometriques/latest')
  @ApiOperation({ summary: 'Ma dernière mesure biométrique' })
  mineLatest(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.latest(u.id);
  }

  @Roles(ALL_ROLES)
  @Get('me/mesures-biometriques/charts')
  @ApiOperation({ summary: 'Série temporelle (metric=weight|bmi|bodyFat|heartRate|hydration)' })
  mineChart(@CurrentUser() u: CurrentUserPayload, @Query() q: BiometrieChartsQueryDto) {
    return this.svc.chart(u.id, q.metric, q.dateFrom, q.dateTo);
  }

  @Roles(ADMIN_ROLES)
  @Get('admin/utilisateurs/:id/mesures-biometriques')
  @ApiOperation({ summary: 'Mesures biométriques d’un utilisateur (admin)' })
  forUser(@Param('id', ParseIntPipe) id: number, @Query() q: ListBiometrieQueryDto) {
    return this.svc.list(id, q);
  }
}
