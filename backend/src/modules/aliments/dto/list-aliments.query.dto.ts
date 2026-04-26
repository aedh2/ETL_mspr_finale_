import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CategorieAliment } from '@prisma/client';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListAlimentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: CategorieAliment })
  @IsOptional()
  @IsEnum(CategorieAliment)
  categorie?: CategorieAliment;
}
