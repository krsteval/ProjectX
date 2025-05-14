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
import { Exclude } from 'class-transformer';

export class CreateGroupPurchaseDto extends CreateOfferPurchaseDto {
  @IsMongoId()
  offerId: string;

  @IsMongoId()
  userId: string;

  @IsNotEmpty()
  @IsNumber()
  price: number;
}

export class FindAllGroupPurchasesDto extends FindAllDto {
  @IsOptional()
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsMongoId()
  offerId?: string;

  @Exclude()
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
