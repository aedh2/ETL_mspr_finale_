import { Body, Controller, Get, Param, ParseIntPipe, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { Role } from '../../common/types/role.enum';
import { ToggleSourceDto } from './dto/toggle-source.dto';
import { SourcesService } from './sources.service';

@ApiTags('super-admin')
@Roles([Role.SUPER_ADMIN])
@Controller('super-admin/sources')
export class SourcesController {
  constructor(private readonly svc: SourcesService) {}

  @Get()
  list() {
    return this.svc.list();
  }

  @Put(':id')
  toggle(@Param('id', ParseIntPipe) id: number, @Body() dto: ToggleSourceDto) {
    return this.svc.toggle(id, dto.actif);
  }
}
