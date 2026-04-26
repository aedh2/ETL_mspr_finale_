import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, ALL_ROLES } from '../../common/types/role.enum';
import { SommeilChartsQueryDto } from './dto/charts.query.dto';
import { ListSommeilQueryDto } from './dto/list-sommeil.query.dto';
import { SommeilService } from './sommeil.service';

@ApiTags('sommeil')
@Controller()
export class SommeilController {
  constructor(private readonly svc: SommeilService) {}

  @Roles(ALL_ROLES)
  @Get('me/sommeil')
  mine(@CurrentUser() u: CurrentUserPayload, @Query() q: ListSommeilQueryDto) {
    return this.svc.list(u.id, q);
  }

  @Roles(ALL_ROLES)
  @Get('me/sommeil/latest')
  mineLatest(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.latest(u.id);
  }

  @Roles(ALL_ROLES)
  @Get('me/sommeil/charts')
  @ApiOperation({ summary: 'metric=duration|quality|stress|steps|heartRate' })
  mineChart(@CurrentUser() u: CurrentUserPayload, @Query() q: SommeilChartsQueryDto) {
    return this.svc.chart(u.id, q.metric, q.dateFrom, q.dateTo);
  }

  @Roles(ADMIN_ROLES)
  @Get('admin/utilisateurs/:id/sommeil')
  forUser(@Param('id', ParseIntPipe) id: number, @Query() q: ListSommeilQueryDto) {
    return this.svc.list(id, q);
  }
}
