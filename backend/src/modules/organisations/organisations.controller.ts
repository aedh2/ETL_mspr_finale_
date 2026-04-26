import { Body, Controller, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { Role } from '../../common/types/role.enum';
import { CreateOrganisationDto, UpdateOrganisationDto } from './dto/upsert-organisation.dto';
import { OrganisationsService } from './organisations.service';

@ApiTags('super-admin')
@Roles([Role.SUPER_ADMIN])
@Controller('super-admin/organisations')
export class OrganisationsController {
  constructor(private readonly svc: OrganisationsService) {}

  @Get()
  list() {
    return this.svc.list();
  }

  @Get(':id')
  byId(@Param('id', ParseIntPipe) id: number) {
    return this.svc.byId(id);
  }

  @Post()
  create(@Body() dto: CreateOrganisationDto) {
    return this.svc.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOrganisationDto) {
    return this.svc.update(id, dto);
  }
}
