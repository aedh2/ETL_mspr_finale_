import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateExerciceDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bodyPartPrincipale?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  muscleCiblePrincipal?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  equipementPrincipal?: string;
}
