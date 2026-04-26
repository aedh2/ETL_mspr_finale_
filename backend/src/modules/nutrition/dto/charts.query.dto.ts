import { ApiProperty, IntersectionType } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';

export const NUTRITION_METRICS = ['caloriesPerDay', 'mealTypePie', 'topAliments'] as const;
export type NutritionMetric = (typeof NUTRITION_METRICS)[number];

export class NutritionChartsQueryDto extends IntersectionType(DateRangeDto) {
  @ApiProperty({ enum: NUTRITION_METRICS })
  @IsIn(NUTRITION_METRICS as unknown as string[])
  metric!: NutritionMetric;
}
