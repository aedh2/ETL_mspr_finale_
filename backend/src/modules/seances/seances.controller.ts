import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, ALL_ROLES } from '../../common/types/role.enum';
import { DateRangeDto } from '../../common/pagination/date-range.dto';
import { ListSeancesQueryDto } from './dto/list-seances.query.dto';
import { SeancesService } from './seances.service';

@ApiTags('seances')
@Controller()
export class SeancesController {
  constructor(private readonly svc: SeancesService) {}

  @Roles(ALL_ROLES)
  @Get('me/seances')
  @ApiOperation({ summary: 'Mes séances (paginé, filtres dateFrom/dateTo/type/caloriesMin)' })
  mine(@CurrentUser() u: CurrentUserPayload, @Query() q: ListSeancesQueryDto) {
    return this.svc.list(u.id, q);
  }

  @Roles(ALL_ROLES)
  @Get('me/seances/kpis')
  mineKpis(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.kpis(u.id);
  }

  @Roles(ALL_ROLES)
  @Get('me/seances/charts')
  mineCharts(@CurrentUser() u: CurrentUserPayload, @Query() q: DateRangeDto) {
    return this.svc.charts(u.id, q.dateFrom, q.dateTo);
  }

  @Roles(ALL_ROLES)
  @Get('me/seances/:id')
  @ApiOperation({ summary: 'Détail séance (ownership vérifié)' })
  mineById(@CurrentUser() u: CurrentUserPayload, @Param('id', ParseIntPipe) id: number) {
    return this.svc.byId(u.id, id);
  }

  @Roles(ALL_ROLES)
  @Get('me/seances/:id/exercices')
  @ApiOperation({ summary: 'Exercices détaillés de ma séance' })
  mineExercices(@CurrentUser() u: CurrentUserPayload, @Param('id', ParseIntPipe) id: number) {
    return this.svc.exercices(u.id, id);
  }

  @Roles(ADMIN_ROLES)
  @Get('admin/utilisateurs/:id/seances')
  @ApiOperation({ summary: "Séances d'un utilisateur (admin)" })
  forUser(@Param('id', ParseIntPipe) id: number, @Query() q: ListSeancesQueryDto) {
    return this.svc.list(id, q);
  }
}
