import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ToggleSourceDto {
  @ApiProperty()
  @IsBoolean()
  actif!: boolean;
}
