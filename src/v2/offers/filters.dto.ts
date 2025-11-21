import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class FindAllActiveOffersDto {
  @ApiPropertyOptional()
  @IsNumber({}, { message: 'page must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  limit?: number;
}

export class FindAllBrandsWithActiveOffersDto extends FindAllActiveOffersDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  category?: string;
}

export class FindAllCategoriesWithActiveOffersDto extends FindAllActiveOffersDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  brand?: string;
}

export class FindAllActiveOffersSearchDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;
  @ApiProperty()
  @IsString()
  gender: string;
}
