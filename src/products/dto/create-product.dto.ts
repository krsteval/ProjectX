import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';
import {
  ProductItem,
  ProductItemAvailableSizes,
  ProductItemPriceInfo,
  ProductItemProperties,
} from '../domain/product-item.model';
import { Brand } from '../../brands/domain/brand';

export class CreateProductDto {
  @ApiProperty({ example: 'test' })
  @IsNotEmpty()
  productDisplayName: string;

  @ApiProperty({ example: 'bra bra bra' })
  @IsNotEmpty()
  shortDescription: string | null;

  // @ApiProperty({ example: 2024 })
  // @IsNotEmpty()
  // @IsNumber()
  // year: number;

  @ApiProperty({ example: 'Clothing or Footwear or Accessories' })
  @IsNotEmpty()
  masterCategory: string;

  @ApiProperty({ example: 'T-shirts' })
  @IsNotEmpty()
  subCategory: string;

  @ApiProperty({ example: 'Casual Shoes' })
  @IsNotEmpty()
  articleType: string;

  // @ApiProperty({ example: 'Summer' })
  // @IsNotEmpty()
  // season: string;

  @ApiProperty({ example: 'Male' })
  @IsNotEmpty()
  gender: string | null;

  // @ApiProperty({ example: 'Sport' })
  // @IsNotEmpty()
  // usage: string | null;

  @ApiPropertyOptional({
    type: () => FileDto,
    example: { id: '66356edb3ed145c34053fccb' },
  })
  @IsOptional()
  photo?: FileDto | null;

  @ApiPropertyOptional({
    type: () => ProductItemProperties,
    example: { rankingTrackingId: 'something' },
  })
  @Type(() => ProductItemProperties)
  properties: ProductItemProperties;

  @ApiPropertyOptional({
    type: ProductItemPriceInfo,
    example: {
      formattedFinalPrice: '695 €',
      formattedInitialPrice: '695 €',
      finalPrice: 695,
      initialPrice: 695,
      percentageDiscount: 10,
      percentageDiscountFormated: '10 %',
      currencyCode: 'EUR',
      isOnSale: false,
      discountLabel: null,
      installmentsLabel: null,
    },
  })
  @Type(() => ProductItemPriceInfo)
  priceInfo: ProductItemPriceInfo;

  @ApiPropertyOptional({
    type: Brand,
    example: {
      id: 8350357,
      name: 'BODE',
    },
  })
  @Type(() => Brand)
  brand: Brand;

  @ApiPropertyOptional({
    type: ProductItemAvailableSizes,
    example: [
      {
        scaleId: 34061,
        size: 'S',
        available: 4,
      },
      {
        scaleId: 34061,
        size: 'M',
        available: 2,
      },
      {
        scaleId: 34061,
        size: 'L',
        available: 1,
      },
      {
        scaleId: 34061,
        size: 'XL',
        available: 5,
      },
      {
        scaleId: 34061,
        size: 'XXL',
        available: 2,
      },
    ],
  })
  @Type(() => ProductItemAvailableSizes)
  availableSizes: ProductItemAvailableSizes[];

  // @ApiProperty({ example: 'NewSeason' })
  // merchandiseLabel: string | null;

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

  @ApiProperty({
    example:
      'Black, White, Red, Green, Orange,Yellow, Brown, Silver, Gold, Blue, Grey, Pink, Purple or Neutral',
  })
  @IsNotEmpty()
  @IsString()
  baseColour: string;

  @Type(() => ProductItem)
  similarItems: ProductItem[];

  @ApiPropertyOptional({ example: 'MG434' })
  @IsString()
  @IsOptional()
  itemLocation?: string | null;

  @ApiProperty({ example: 'SHO-0001' })
  @IsNotEmpty()
  referenceNumber: string | null;

  @ApiProperty({ example: 'Bla bla bla...' })
  @IsNotEmpty()
  description: string | null;
}
