import { Min } from 'class-validator';

import { Type } from 'class-transformer';
import { IsNumber } from 'class-validator';

import { IsOptional, IsString } from 'class-validator';

export class FindAllBrandsWithActiveOffersDto {
  @IsString()
  @IsOptional()
  category?: string;

  @IsNumber({}, { message: 'page must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  limit?: number;
}

export class FindAllCategoriesWithActiveOffersDto {
  @IsString()
  @IsOptional()
  brand?: string;

  @IsNumber({}, { message: 'page must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  limit?: number;
}
