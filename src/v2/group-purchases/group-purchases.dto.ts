import {
  IsArray,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { CreateOfferPurchaseDto } from '../offers/offers.dto';
import { FindAllDto } from '../core/core.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ShippingCarrierStatusEnum,
  DeliveryMethodStatusEnum,
  PurchaseStatusEnum,
} from '../offers/types';

export class UpdateGroupPurchaseOfferDto {
  @ApiProperty()
  @IsString()
  @IsOptional()
  trackingNumber?: string;

  @ApiProperty()
  @IsEnum(ShippingCarrierStatusEnum)
  @IsOptional()
  shippingCarrier?: ShippingCarrierStatusEnum;

  @ApiProperty()
  @IsEnum(PurchaseStatusEnum)
  @IsOptional()
  purchaseStatus?: PurchaseStatusEnum;

  @IsString()
  @IsOptional()
  stripeId?: string;
}

export class CreateGroupPurchaseDto extends CreateOfferPurchaseDto {
  @IsMongoId()
  offerId: string;

  @IsMongoId()
  userId: string;

  @IsNotEmpty()
  @IsNumber()
  price: number;

  @IsString()
  purchaseStatus?: string;

  @IsEnum(DeliveryMethodStatusEnum)
  @IsOptional()
  deliveryMethod?: DeliveryMethodStatusEnum;
}

export class FindAllGroupPurchasesDto extends FindAllDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  offerId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: ['active', 'canceled'] })
  @IsOptional()
  status?: string[];
}

export class FindAllGroupPurchasesForOfferDto {
  @IsArray()
  offerIds?: string[];
}

export class FindAllGroupPurchasesByUserIdDto extends FindAllDto {
  @IsMongoId()
  userId: string;

  @IsOptional()
  @IsString()
  status?: string;
}
