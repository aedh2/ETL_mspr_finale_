import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';

export const QUALITE_METRICS = [
  'levels',
  'decisions',
  'top-rules',
  'top-fields',
  'by-source',
  'by-lot',
  'timeline',
] as const;
export type QualiteMetric = (typeof QUALITE_METRICS)[number];

export class QualiteChartsQueryDto extends IntersectionType(DateRangeDto) {
  @ApiProperty({ enum: QUALITE_METRICS })
  @IsIn(QUALITE_METRICS as unknown as string[])
  metric!: QualiteMetric;
}
