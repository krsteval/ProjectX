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
import { FindAllDto } from '../core/core.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsEnum(CATEGORY_IDS, { message: 'invalid category' })
  @IsNotEmpty()
  categoryId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsMongoId()
  brandId: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiProperty()
  @IsEnum(GenderEnum)
  @IsNotEmpty()
  gender: GenderEnum;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  baseColor: string;

  @ApiProperty()
  @IsEnum(SeasonEnum)
  @IsNotEmpty()
  season: SeasonEnum;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  retailPrice: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty()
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

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  compositionCare?: string;
}

export class UpdateProductDto extends CreateProductDto {}

export class FindAllProductsDto extends FindAllDto {}

class ProductByIdDto {
  @ApiProperty()
  @IsMongoId()
  @IsNotEmpty()
  id: string;
}

export class DeleteProductDto extends ProductByIdDto {}

export class GetProductByIdDto extends ProductByIdDto {}
