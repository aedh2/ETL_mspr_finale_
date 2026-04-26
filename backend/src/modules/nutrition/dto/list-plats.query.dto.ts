import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { TypeRepas } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListPlatsQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {
  @ApiPropertyOptional({ enum: TypeRepas })
  @IsOptional()
  @IsEnum(TypeRepas)
  typeRepas?: TypeRepas;
}

export class ListJournalQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {
  @ApiPropertyOptional({ enum: TypeRepas })
  @IsOptional()
  @IsEnum(TypeRepas)
  typeRepas?: TypeRepas;
}
