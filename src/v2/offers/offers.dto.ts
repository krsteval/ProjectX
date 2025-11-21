import {
  IsArray,
  IsBoolean,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsPhoneNumber,
  Min,
  registerDecorator,
  Validate,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { IsEnum, IsOptional, IsString, IsEmail } from 'class-validator';
import {
  AdminAllowedOfferStatusEnum,
  OfferStatusEnum,
  DeliveryMethodStatusEnum,
} from './types';
import { CreateProductDto } from '../products/products.dto';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// Custom validator to check if a date string is in the future
function IsFutureDate(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          // Ensure that the value is a string and a valid date in the future.
          return typeof value === 'string' && new Date(value) > new Date();
        },
      },
    });
  };
}

// Custom validator to check if a map has only number values.
// Used for availableSizes
@ValidatorConstraint({ name: 'isNumberMap', async: false })
class IsNumberMapConstraint implements ValidatorConstraintInterface {
  validate(obj: Record<string, any>) {
    return (
      obj &&
      typeof obj === 'object' &&
      Object.values(obj).every((value) => typeof value === 'number')
    );
  }

  defaultMessage() {
    return 'each value in availableSizes must be a number';
  }
}

export class CreateOfferDto extends CreateProductDto {
  @ApiProperty()
  @IsISO8601({ strict: true })
  @IsFutureDate({ message: 'expiresAt must be in the future' })
  expiresAt: string;

  @ApiProperty()
  @IsISO8601({ strict: true })
  startsAt: string;

  @ApiProperty()
  @IsObject()
  @Validate(IsNumberMapConstraint)
  availableSizes: Record<string, number>;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  referenceNumber: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  compositionCare?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  deliveryReturns?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  productId?: string;
}

export class UpdateOfferDto {
  @IsEnum(AdminAllowedOfferStatusEnum, {
    message: 'status must be a completed, canceled or active',
  })
  @IsOptional()
  status?: AdminAllowedOfferStatusEnum;

  @IsISO8601({ strict: true })
  @IsOptional()
  @IsFutureDate({ message: 'expiresAt must be in the future' })
  expiresAt?: string;

  @IsISO8601({ strict: true })
  @IsOptional()
  @IsFutureDate({ message: 'startsAt must be in the future' })
  startsAt?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  referenceNumber: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  compositionCare?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  deliveryReturns?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  productId?: string;
}

export class FindAllOffersDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  brand?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional()
  @IsEnum(OfferStatusEnum)
  @IsOptional()
  status?: OfferStatusEnum;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'page must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  limit?: number;
}

export class FindAllOffersDtoSearch {
  @ApiProperty()
  @IsString()
  gender: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ example: 'createdAt' })
  @IsString()
  @IsOptional()
  orderBy?: string;

  @ApiPropertyOptional({ default: 'desc', example: 'desc' })
  @IsString()
  @IsOptional()
  order?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsNumber({}, { message: 'page must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  page?: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  limit?: number;
}

export class FindAllOffersDtoSearchParams {
  @ApiPropertyOptional({
    example: ['67c87d4c6eee28ca61282e9a', '67d2e0aa3289d587adb977e8'],
  })
  @IsArray()
  @IsOptional()
  brands?: string[];

  @ApiPropertyOptional({ example: ['footwear_sneakers', 'clothing_sweaters'] })
  @IsArray()
  @IsOptional()
  categories?: string[];

  @ApiPropertyOptional({ example: ['S', 'XL'] })
  @IsArray()
  @IsOptional()
  sizes?: string[];

  @ApiPropertyOptional({ example: ['red', 'black'] })
  @IsArray()
  @IsOptional()
  colors?: string[];

  @ApiPropertyOptional({ default: false, example: false })
  @IsBoolean()
  @IsOptional()
  lastSizeLeft?: boolean;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'limit must be a number' })
  @Type(() => Number)
  @IsOptional()
  @Min(1)
  minPriceRange?: number;

  @ApiPropertyOptional({ example: 10000 })
  @IsNumber()
  @IsOptional()
  maxPriceRange?: number;
}

class PurchasesInfo {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingName: string;

  @ApiProperty()
  @IsEmail()
  shippingEmail: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingAddress: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingCity: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingState: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingCountry: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  shippingZip: string;

  @ApiProperty({ example: '+1 718 222 2222' })
  @IsNotEmpty()
  @IsPhoneNumber('US')
  shippingPhone: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingName: string;

  @ApiProperty()
  @IsEmail()
  billingEmail: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingAddress: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingCity: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingState: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingCountry: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  billingZip: string;

  @ApiPropertyOptional({ example: DeliveryMethodStatusEnum.STANDARD })
  @IsEnum(DeliveryMethodStatusEnum)
  @IsOptional()
  deliveryMethod?: DeliveryMethodStatusEnum;
}

export class CreateOfferPurchaseDto extends PurchasesInfo {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  size: string;
}

export class MultipleOfferPurchaseDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  offerId: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  size: string;
}

export class CreateMultipleOfferPurchasesDto extends PurchasesInfo {
  @ApiProperty({ type: () => [MultipleOfferPurchaseDto] })
  @IsArray()
  purchaseOffers: MultipleOfferPurchaseDto[];
}
