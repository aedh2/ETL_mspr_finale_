import { Body, Controller, Get, Param, ParseIntPipe, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { ListExercicesQueryDto } from './dto/list-exercices.query.dto';
import { UpdateExerciceDto } from './dto/update-exercice.dto';
import { ExercicesService } from './exercices.service';

@ApiTags('exercices')
@Controller()
export class ExercicesController {
  constructor(private readonly svc: ExercicesService) {}

  @Public()
  @Get('exercices')
  @ApiOperation({ summary: 'Catalogue paginé des exercices' })
  list(@Query() q: ListExercicesQueryDto) {
    return this.svc.list(q);
  }

  @Public()
  @Get('exercices/filters')
  @ApiOperation({ summary: 'Valeurs distinctes pour filtrer le catalogue' })
  filters() {
    return this.svc.filters();
  }

  @Public()
  @Get('exercices/:id')
  @ApiOperation({ summary: 'Détail d’un exercice (instructions, muscles)' })
  byId(@Param('id', ParseIntPipe) id: number) {
    return this.svc.byId(id);
  }

  @Roles(ADMIN_ROLES)
  @Put('admin/exercices/:id')
  @ApiOperation({ summary: 'Correction des métadonnées exercice (admin)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateExerciceDto) {
    return this.svc.update(id, dto);
  }
}
