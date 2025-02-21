import { FileType } from '../../files/domain/file';
import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';
import { Brand } from '../../brands/domain/brand';

export class ProductItem {
  id: number | string;
  productDisplayName: string;
  shortDescription: string | null;
  // merchantId: number | null;
  brand: Brand | null;
  gender: string | null;
  masterCategory: string; // Footwear
  subCategory: string; // Shoes
  articleType: string | null; // Casual Shoes
  baseColour: string;
  // season: string | null; //Summer, Winter, Fall
  // year: number;
  // usage: string | null; // Casual, Sport
  photo?: FileType | null;
  gallery?: [FileType] | [];
  bucketItemId?: string;
  priceInfo: ProductItemPriceInfo;
  // merchandiseLabel: string | null; // NewSeason or null
  availableSizes: ProductItemAvailableSizes[] | [];
  selectedSize?: ProductItemAvailableSizes[] | null;
  stockTotal: number;
  outOfStock: boolean;
  dateOfExpiration: Date;
  referenceNumber?: string | null;
  description?: string | null;
  properties: ProductItemProperties;
  similarItems: ProductItem[] | [];
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
  stripeProductId?: string | null;

  // new from the document
  composition?: string | null;
  deliveryAndReturns?: string | null;
}

export class ProductItemPriceInfo {
  @ApiProperty()
  @IsNumber()
  id: number;
  formattedFinalPrice: string;
  formattedInitialPrice: string;
  finalPrice: number;
  percentageDiscount: number;
  percentageDiscountFormated: string;
  initialPrice: number;
  currencyCode: string;
  isOnSale: boolean;
}

/**
 *@description example: { "available": 12, "size": "S" },
 */
export class ProductItemAvailableSizes {
  scaleId?: number;
  bucketItemId?: string;
  size: string;
  available: number; // if is 0 that's mean all are bought
}

export class ProductItemProperties {
  rankingTrackingId: string;
}
