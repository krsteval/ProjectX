import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';
import {
  ProductItemAvailableSizes,
  ProductItemPriceInfo,
  ProductItemProperties,
} from '../domain/product-item.model';
import { Brand } from '../domain/brand.model';

export class CreateProductDto {
  @ApiProperty({ example: 'test' })
  @IsNotEmpty()
  productDisplayName: string;

  @ApiProperty({ example: 'bra bra bra' })
  @IsNotEmpty()
  shortDescription: string | null;

  merchantId: number | null;
  @IsNotEmpty()
  @IsNumber()
  year: number;

  @ApiProperty({ example: 'Footwear' })
  @IsNotEmpty()
  masterCategory: string;

  @ApiProperty({ example: 'Shoes' })
  @IsNotEmpty()
  subCategory: string;

  @ApiProperty({ example: 'Casual Shoes' })
  @IsNotEmpty()
  articleType: string;

  @ApiProperty({ example: 'Summer' })
  @IsNotEmpty()
  season: string;

  @ApiProperty({ example: 'Male' })
  @IsNotEmpty()
  gender: string | null;

  @ApiProperty({ example: 'Sport' })
  @IsNotEmpty()
  usage: string | null;

  @ApiPropertyOptional({ type: () => FileDto })
  @IsOptional()
  photo?: FileDto | null;

  @ApiPropertyOptional({ type: () => ProductItemProperties })
  @Type(() => ProductItemProperties)
  properties: ProductItemProperties;

  @ApiPropertyOptional({ type: ProductItemPriceInfo })
  @Type(() => ProductItemPriceInfo)
  priceInfo: ProductItemPriceInfo;

  @ApiPropertyOptional({ type: Brand })
  @Type(() => Brand)
  brand: Brand;

  @ApiPropertyOptional({ type: ProductItemAvailableSizes })
  @Type(() => ProductItemAvailableSizes)
  availableSizes: ProductItemAvailableSizes[];

  @ApiProperty({ example: 'NewSeason' })
  merchandiseLabel: string | null;

  isCustomizable: boolean;

  @ApiProperty({ example: 150 })
  @IsNotEmpty()
  @IsNumber()
  stockTotal: number;

  url: string | null;

  isForMembers: boolean;

  @ApiProperty({ example: false })
  outOfStock: boolean;

  @ApiProperty({ example: '2024-05-02T23:33:23.971Z' })
  @IsNotEmpty()
  // @IsDate()
  dateOfExpiration: Date;

  @ApiProperty({ example: 'Shirt' })
  @IsNotEmpty()
  @IsString()
  type: string;

  @ApiProperty({ example: 'Blue' })
  @IsNotEmpty()
  @IsString()
  baseColour: string;
}
