import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ToggleRegleDto {
  @ApiProperty()
  @IsBoolean()
  actif!: boolean;
}
