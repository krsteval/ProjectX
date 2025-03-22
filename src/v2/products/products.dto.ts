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
} from 'class-validator';
import { GenderEnum, SeasonEnum } from './types';
import { CATEGORY_IDS } from '../categories/consts';
import { FindAllDto } from '../core/core.dto';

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

export class FindAllProductsDto extends FindAllDto {}

class ProductByIdDto {
  @IsMongoId()
  @IsNotEmpty()
  id: string;
}

export class DeleteProductDto extends ProductByIdDto {}

export class GetProductByIdDto extends ProductByIdDto {}
