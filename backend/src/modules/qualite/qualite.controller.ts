import { Body, Controller, Get, Param, ParseIntPipe, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { QualiteChartsQueryDto } from './dto/charts.query.dto';
import { ListControlesQueryDto } from './dto/list-controles.query.dto';
import { ToggleRegleDto } from './dto/toggle-regle.dto';
import { QualiteService } from './qualite.service';

@ApiTags('admin-qualite')
@Roles(ADMIN_ROLES)
@Controller('admin')
export class QualiteController {
  constructor(private readonly svc: QualiteService) {}

  @Get('qualite/controles')
  list(@Query() q: ListControlesQueryDto) {
    return this.svc.listControles(q);
  }

  @Get('qualite/controles/:id')
  byId(@Param('id', ParseIntPipe) id: number) {
    return this.svc.controleById(id);
  }

  @Get('qualite/kpis')
  kpis() {
    return this.svc.kpis();
  }

  @Get('qualite/charts')
  @ApiOperation({ summary: 'metric=levels|decisions|top-rules|top-fields|by-source|by-lot|timeline' })
  charts(@Query() q: QualiteChartsQueryDto) {
    return this.svc.charts(q.metric, q.dateFrom, q.dateTo);
  }

  @Get('regles-qualite')
  listRegles() {
    return this.svc.listRegles();
  }

  @Get('regles-qualite/:id')
  regleById(@Param('id', ParseIntPipe) id: number) {
    return this.svc.regleById(id);
  }

  @Put('regles-qualite/:id')
  toggleRegle(@Param('id', ParseIntPipe) id: number, @Body() dto: ToggleRegleDto) {
    return this.svc.toggleRegle(id, dto.actif);
  }
}
