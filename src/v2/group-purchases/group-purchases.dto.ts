import {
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
  @Exclude()
  search?: string;

  @IsOptional()
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsMongoId()
  offerId?: string;
}

export class FindAllGroupPurchasesByUserIdDto {
  @IsMongoId()
  userId: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsNumber()
  page?: number;

  @IsOptional()
  @IsNumber()
  limit?: number;
}
