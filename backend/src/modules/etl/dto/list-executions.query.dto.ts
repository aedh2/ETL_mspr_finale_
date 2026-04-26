import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { StatutExecution } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListExecutionsQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {
  @ApiPropertyOptional({ enum: StatutExecution })
  @IsOptional()
  @IsEnum(StatutExecution)
  statut?: StatutExecution;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sourceId?: number;
}
