import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CategorieAliment } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateAlimentDto {
  @ApiProperty()
  @IsString()
  nom!: string;

  @ApiPropertyOptional({ enum: CategorieAliment })
  @IsOptional()
  @IsEnum(CategorieAliment)
  categorie?: CategorieAliment;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  caloriesKcal?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  proteinesG?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  glucidesG?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  lipidesG?: number;
}

export class UpdateAlimentDto extends CreateAlimentDto {}
