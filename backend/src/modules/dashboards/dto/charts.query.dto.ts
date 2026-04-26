import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { ADMIN_DASHBOARD_METRICS, AdminDashboardMetric } from '../dashboards.service';

export class AdminDashboardChartsQueryDto {
  @ApiProperty({ enum: ADMIN_DASHBOARD_METRICS })
  @IsIn(ADMIN_DASHBOARD_METRICS as unknown as string[])
  metric!: AdminDashboardMetric;
}
