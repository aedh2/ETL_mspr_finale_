import { ApiProperty } from '@nestjs/swagger';
import { Statut } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class PatchStatutDto {
  @ApiProperty({ enum: Statut })
  @IsEnum(Statut)
  statut!: Statut;
}
