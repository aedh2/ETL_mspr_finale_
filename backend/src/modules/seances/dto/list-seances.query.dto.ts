import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { TypeEntrainement } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListSeancesQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {
  @ApiPropertyOptional({ enum: TypeEntrainement })
  @IsOptional()
  @IsEnum(TypeEntrainement)
  type?: TypeEntrainement;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  caloriesMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  caloriesMax?: number;
}
