import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatutLot } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class PatchLotStatutDto {
  @ApiProperty({ enum: StatutLot })
  @IsEnum(StatutLot)
  statut!: StatutLot;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  commentaire?: string;
}
