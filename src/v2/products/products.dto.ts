import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsArray,
  IsEnum,
  IsMongoId,
  IsUrl,
  Min,
  ArrayMinSize,
  IsOptional,
} from 'class-validator';
import { GenderEnum, SeasonEnum } from './types';
import { CATEGORY_IDS } from '../categories/consts';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsEnum(CATEGORY_IDS, { message: 'invalid category' })
  @IsNotEmpty()
  categoryId: string;

  @IsNotEmpty()
  @IsMongoId()
  brandId: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(GenderEnum)
  @IsNotEmpty()
  gender: GenderEnum;

  @IsString()
  @IsNotEmpty()
  baseColor: string;

  @IsEnum(SeasonEnum)
  @IsNotEmpty()
  season: SeasonEnum;

  @IsNumber()
  @Min(0)
  retailPrice: number;

  @IsNumber()
  @Min(0)
  price: number;

  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  sizes: string[];

  @IsArray()
  @IsUrl({}, { each: true })
  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  images: string[];
}

export class UpdateProductDto extends CreateProductDto {}

export class FindAllProductsDto {
  @IsString()
  @IsOptional()
  search?: string;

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

class ProductByIdDto {
  @IsMongoId()
  @IsNotEmpty()
  id: string;
}

export class DeleteProductDto extends ProductByIdDto {}

export class GetProductByIdDto extends ProductByIdDto {}

