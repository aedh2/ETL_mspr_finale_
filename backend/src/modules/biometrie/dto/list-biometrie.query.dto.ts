import { IntersectionType } from '@nestjs/swagger';
import { DateRangeDto } from '../../../common/pagination/date-range.dto';
import { PaginationQueryDto } from '../../../common/pagination/pagination.dto';

export class ListBiometrieQueryDto extends IntersectionType(PaginationQueryDto, DateRangeDto) {}
