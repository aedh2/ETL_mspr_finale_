import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { CurrentUserPayload } from '../../common/auth/current-user.types';
import { Roles } from '../../common/auth/roles.decorator';
import { ALL_ROLES } from '../../common/types/role.enum';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ProfilService } from './profil.service';

@ApiTags('me')
@Roles(ALL_ROLES)
@Controller('me')
export class ProfilController {
  constructor(private readonly svc: ProfilService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Mon profil' })
  profile(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.getProfile(u.id);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Modifier mon profil' })
  updateProfile(@CurrentUser() u: CurrentUserPayload, @Body() dto: UpdateProfileDto) {
    return this.svc.updateProfile(u.id, dto);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'KPI tableau de bord utilisateur (poids, IMC, sommeil, calories, séances)' })
  dashboard(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.dashboard(u.id);
  }

  @Get('kpis')
  @ApiOperation({ summary: 'Alias de /me/dashboard' })
  kpis(@CurrentUser() u: CurrentUserPayload) {
    return this.svc.dashboard(u.id);
  }
}
