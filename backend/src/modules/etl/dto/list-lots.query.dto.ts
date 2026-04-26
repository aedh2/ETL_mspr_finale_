import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { StatutLot } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListLotsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: StatutLot })
  @IsOptional()
  @IsEnum(StatutLot)
  statut?: StatutLot;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  executionId?: number;
}
