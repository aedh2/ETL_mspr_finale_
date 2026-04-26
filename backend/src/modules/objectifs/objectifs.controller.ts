import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ALL_ROLES } from '../../common/types/role.enum';
import { ObjectifsService } from './objectifs.service';

@ApiTags('me')
@Roles(ALL_ROLES)
@Controller('me/objectifs')
export class ObjectifsController {
  constructor(private readonly svc: ObjectifsService) {}

  @Get()
  @ApiOperation({ summary: 'Historique de mes objectifs' })
  list(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.list(u.id);
  }

  @Get('actif')
  @ApiOperation({ summary: 'Mon objectif actif' })
  actif(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.actif(u.id);
  }
}
