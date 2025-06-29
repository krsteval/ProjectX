import {
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { CreateOfferPurchaseDto } from '../offers/offers.dto';
import { FindAllDto } from '../core/core.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGroupPurchaseDto extends CreateOfferPurchaseDto {
  @IsMongoId()
  offerId: string;

  @IsMongoId()
  userId: string;

  @IsNotEmpty()
  @IsNumber()
  price: number;

  @IsString()
  @IsOptional()
  trackingNumber?: string;
  @IsString()
  @IsOptional()
  shippingCarrier?: string;

  @IsString()
  @IsOptional()
  stripeId?: string;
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
