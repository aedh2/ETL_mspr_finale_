import { Controller, Get, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES } from '../../common/types/role.enum';
import { ExportsService } from './exports.service';

@ApiTags('admin-exports')
@Roles(ADMIN_ROLES)
@Controller('admin/exports')
export class ExportsController {
  constructor(private readonly svc: ExportsService) {}

  @Get('utilisateurs')
  @ApiOperation({ summary: 'Export CSV streamé — tous les utilisateurs' })
  utilisateurs(@Res() res: Response) {
    return this.svc.utilisateurs(res);
  }

  @Get('nutrition')
  nutrition(@Res() res: Response) {
    return this.svc.nutrition(res);
  }

  @Get('sport')
  sport(@Res() res: Response) {
    return this.svc.sport(res);
  }

  @Get('sommeil')
  sommeil(@Res() res: Response) {
    return this.svc.sommeil(res);
  }

  @Get('qualite')
  qualite(@Res() res: Response) {
    return this.svc.qualite(res);
  }
}
