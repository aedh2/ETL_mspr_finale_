import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';

export const SOMMEIL_METRICS = ['duration', 'quality', 'stress', 'steps', 'heartRate'] as const;
export type SommeilMetric = (typeof SOMMEIL_METRICS)[number];

export class SommeilChartsQueryDto extends IntersectionType(DateRangeDto) {
  @ApiProperty({ enum: SOMMEIL_METRICS })
  @IsIn(SOMMEIL_METRICS as unknown as string[])
  metric!: SommeilMetric;
}
