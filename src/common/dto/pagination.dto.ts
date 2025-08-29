import { Type } from 'class-transformer';
import {
    IsInt,
    Min,
    IsOptional,
    IsIn,
    IsString,
    IsObject,
} from 'class-validator';

export class ListQueryDto {
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    @Type(() => Number)
    @IsInt()
    @Min(1)
    limit?: number = 10;

    @IsOptional()
    @IsString()
    sortBy?: string;

    @IsOptional()
    @IsIn(['ASC', 'DESC', 'asc', 'desc'])
    order?: 'ASC' | 'DESC' | 'asc' | 'desc' = 'ASC';

    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsObject()
    filters?: Record<string, any>;
}

export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}
