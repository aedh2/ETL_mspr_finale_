import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/auth/roles.decorator';
import { ADMIN_ROLES, Role } from '../../common/types/role.enum';
import { DashboardsService } from './dashboards.service';

@ApiTags('dashboards')
@Controller()
export class DashboardsController {
  constructor(private readonly svc: DashboardsService) {}

  @Roles(ADMIN_ROLES)
  @Get('admin/dashboard')
  admin() {
    return this.svc.adminDashboard();
  }

  @Roles([Role.SUPER_ADMIN])
  @Get('super-admin/dashboard')
  superAdmin() {
    return this.svc.superAdminDashboard();
  }

  @Roles([Role.SUPER_ADMIN])
  @Get('super-admin/monitoring/etl')
  monitoringEtl() {
    return this.svc.monitoringEtl();
  }

  @Roles([Role.SUPER_ADMIN])
  @Get('super-admin/monitoring/qualite')
  monitoringQualite() {
    return this.svc.monitoringQualite();
  }
}
