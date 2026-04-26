import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import {
  DecisionFinale,
  EtapePipeline,
  NiveauQualite,
  TypeControle,
} from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListControlesQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {
  @ApiPropertyOptional({ enum: NiveauQualite })
  @IsOptional()
  @IsEnum(NiveauQualite)
  niveau?: NiveauQualite;

  @ApiPropertyOptional({ enum: TypeControle })
  @IsOptional()
  @IsEnum(TypeControle)
  typeControle?: TypeControle;

  @ApiPropertyOptional({ enum: DecisionFinale })
  @IsOptional()
  @IsEnum(DecisionFinale)
  decisionFinale?: DecisionFinale;

  @ApiPropertyOptional({ enum: EtapePipeline })
  @IsOptional()
  @IsEnum(EtapePipeline)
  etapePipeline?: EtapePipeline;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entite?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lotId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  regleId?: number;
}
