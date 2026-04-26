import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CompareQueryDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lotId!: number;

  @ApiProperty()
  @IsString()
  entite!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refExterne?: string;
}
