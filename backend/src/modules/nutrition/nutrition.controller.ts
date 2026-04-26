import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, ALL_ROLES } from '../../common/types/role.enum';
import { NutritionChartsQueryDto } from './dto/charts.query.dto';
import { ListJournalQueryDto, ListPlatsQueryDto } from './dto/list-plats.query.dto';
import { NutritionService } from './nutrition.service';

@ApiTags('nutrition')
@Controller()
export class NutritionController {
  constructor(private readonly svc: NutritionService) {}

  @Roles(ALL_ROLES)
  @Get('me/plats')
  minePlats(@CurrentUser() u: CurrentUserPayload, @Query() q: ListPlatsQueryDto) {
    return this.svc.listPlats(u.id, q);
  }

  @Roles(ALL_ROLES)
  @Get('me/plats/:id')
  minePlatById(@CurrentUser() u: CurrentUserPayload, @Param('id', ParseIntPipe) id: number) {
    return this.svc.platById(u.id, id);
  }

  @Roles(ALL_ROLES)
  @Get('me/plats/:id/lignes')
  @ApiOperation({ summary: 'Lignes du plat + somme calories (vs caloriesTotalesKcal)' })
  minePlatLignes(@CurrentUser() u: CurrentUserPayload, @Param('id', ParseIntPipe) id: number) {
    return this.svc.platLignes(u.id, id);
  }

  @Roles(ALL_ROLES)
  @Get('me/journal-alimentaire')
  mineJournal(@CurrentUser() u: CurrentUserPayload, @Query() q: ListJournalQueryDto) {
    return this.svc.listJournal(u.id, q);
  }

  @Roles(ALL_ROLES)
  @Get('me/nutrition/charts')
  @ApiOperation({ summary: 'metric=caloriesPerDay|mealTypePie|topAliments' })
  mineCharts(@CurrentUser() u: CurrentUserPayload, @Query() q: NutritionChartsQueryDto) {
    return this.svc.charts(u.id, q.metric, q.dateFrom, q.dateTo);
  }

  @Roles(ADMIN_ROLES)
  @Get('admin/utilisateurs/:id/plats')
  forUser(@Param('id', ParseIntPipe) id: number, @Query() q: ListPlatsQueryDto) {
    return this.svc.listPlats(id, q);
  }
}
