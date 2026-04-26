import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { PaginationQueryDto } from '../../common/pagination/pagination.dto';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { CompareQueryDto } from './dto/compare.query.dto';
import { ListExecutionsQueryDto } from './dto/list-executions.query.dto';
import { ListLotsQueryDto } from './dto/list-lots.query.dto';
import { PatchLotStatutDto } from './dto/patch-lot-statut.dto';
import { EtlService } from './etl.service';

@ApiTags('admin-etl')
@Roles(ADMIN_ROLES)
@Controller('admin/etl')
export class EtlController {
  constructor(private readonly svc: EtlService) {}

  @Get('executions')
  listExecutions(@Query() q: ListExecutionsQueryDto) {
    return this.svc.listExecutions(q);
  }

  @Get('executions/:id')
  executionById(@Param('id', ParseIntPipe) id: number) {
    return this.svc.executionById(id);
  }

  @Get('lots')
  listLots(@Query() q: ListLotsQueryDto) {
    return this.svc.listLots(q);
  }

  @Get('lots/:id')
  lotById(@Param('id', ParseIntPipe) id: number) {
    return this.svc.lotById(id);
  }

  @Patch('lots/:id/statut')
  patchLotStatut(@Param('id', ParseIntPipe) id: number, @Body() dto: PatchLotStatutDto) {
    return this.svc.patchLotStatut(id, dto);
  }

  @Get('lots/:id/resume')
  lotResume(@Param('id', ParseIntPipe) id: number) {
    return this.svc.lotResume(id);
  }

  @Get('lots/:id/raw')
  lotRaw(@Param('id', ParseIntPipe) id: number, @Query() p: PaginationQueryDto) {
    return this.svc.lotRaw(id, p.page, p.pageSize);
  }

  @Get('lots/:id/staging')
  lotStaging(@Param('id', ParseIntPipe) id: number, @Query() p: PaginationQueryDto) {
    return this.svc.lotStaging(id, p.page, p.pageSize);
  }

  @Get('lots/:id/controles')
  lotControles(@Param('id', ParseIntPipe) id: number, @Query() p: PaginationQueryDto) {
    return this.svc.lotControles(id, p.page, p.pageSize);
  }

  @Get('lots/:id/impacts')
  lotImpacts(@Param('id', ParseIntPipe) id: number) {
    return this.svc.lotImpacts(id);
  }

  @Get('compare')
  @ApiOperation({ summary: 'Vue avant/après ETL : brut + staging + controles pour un (lot,entite,refExterne)' })
  compare(@Query() q: CompareQueryDto) {
    return this.svc.compare(q);
  }
}
