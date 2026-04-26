import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, ALL_ROLES } from '../../common/types/role.enum';
import { PhotosService } from './photos.service';

@ApiTags('photos')
@Controller()
export class PhotosController {
  constructor(private readonly svc: PhotosService) {}

  @Roles(ALL_ROLES)
  @Get('me/photos-progression')
  @ApiOperation({ summary: 'Mes photos avant/après' })
  mine(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.list(u.id);
  }

  @Roles(ADMIN_ROLES)
  @Get('admin/utilisateurs/:id/photos')
  @ApiOperation({ summary: "Photos d'un utilisateur (admin)" })
  forUser(@Param('id', ParseIntPipe) id: number) {
    return this.svc.list(id);
  }
}
