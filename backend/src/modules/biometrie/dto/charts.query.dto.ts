import { ApiProperty } from '@nestjs/swagger';
import { IntersectionType } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';

export const BIOMETRIE_METRICS = ['weight', 'bmi', 'bodyFat', 'heartRate', 'hydration'] as const;
export type BiometrieMetric = (typeof BIOMETRIE_METRICS)[number];

export class BiometrieChartsQueryDto extends IntersectionType(DateRangeDto) {
  @ApiProperty({ enum: BIOMETRIE_METRICS })
  @IsIn(BIOMETRIE_METRICS as unknown as string[])
  metric!: BiometrieMetric;
}
