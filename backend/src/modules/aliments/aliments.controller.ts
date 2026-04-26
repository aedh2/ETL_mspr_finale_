import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/auth/public.decorator';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { AlimentsService } from './aliments.service';
import { ListAlimentsQueryDto } from './dto/list-aliments.query.dto';
import { CreateAlimentDto, UpdateAlimentDto } from './dto/upsert-aliment.dto';

@ApiTags('aliments')
@Controller()
export class AlimentsController {
  constructor(private readonly svc: AlimentsService) {}

  @Public()
  @Get('aliments')
  @ApiOperation({ summary: 'Catalogue paginé des aliments' })
  list(@Query() q: ListAlimentsQueryDto) {
    return this.svc.list(q);
  }

  @Public()
  @Get('aliments/:id')
  @ApiOperation({ summary: "Détail d'un aliment" })
  byId(@Param('id', ParseIntPipe) id: number) {
    return this.svc.byId(id);
  }

  @Roles(ADMIN_ROLES)
  @Post('admin/aliments')
  @ApiOperation({ summary: 'Créer un aliment (admin)' })
  create(@Body() dto: CreateAlimentDto) {
    return this.svc.create(dto);
  }

  @Roles(ADMIN_ROLES)
  @Put('admin/aliments/:id')
  @ApiOperation({ summary: 'Modifier un aliment (admin)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateAlimentDto) {
    return this.svc.update(id, dto);
  }

  @Roles(ADMIN_ROLES)
  @Delete('admin/aliments/:id')
  @ApiOperation({ summary: 'Supprimer un aliment (admin)' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.svc.remove(id);
  }
}
