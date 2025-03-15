import {
  IsISO8601,
  IsNumber,
  IsObject,
  Min,
  registerDecorator,
  Validate,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OfferStatusEnum } from './types';
import { CreateProductDto } from '../products/products.dto';
import { Type } from 'class-transformer';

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
  @IsISO8601({ strict: true })
  @IsFutureDate({ message: 'expiresAt must be in the future' })
  expiresAt: string;

  @IsISO8601({ strict: true })
  startsAt: string;

  @IsObject()
  @Validate(IsNumberMapConstraint)
  availableSizes: Record<string, number>;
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
