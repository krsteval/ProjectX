import { IsISO8601, IsNumber, Min } from 'class-validator';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OfferStatusEnum } from './types';
import { CreateProductDto } from '../products/products.dto';
import { Type } from 'class-transformer';
import { Prop } from '@nestjs/mongoose';

export class CreateOfferDto extends CreateProductDto {
  @IsISO8601({ strict: true })
  @Prop({
    required: true,
    validate: {
      validator: function (value: Date) {
        return value > new Date();
      },
      message: 'expiresAt must be in the future',
    },
  })
  expiresAt: string;

  @IsISO8601({ strict: true })
  @Prop({
    required: true,
    validate: {
      validator: function (value: Date) {
        return value > new Date();
      },
      message: 'startsAt must be in the future',
    },
  })
  startsAt: string;
}

export class FindAllOffersDto {
  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  brand?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsEnum(OfferStatusEnum)
  @IsOptional()
  status?: OfferStatusEnum;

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
