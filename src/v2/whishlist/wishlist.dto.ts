import {
  IsBoolean,
  IsISO8601,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  registerDecorator,
  Validate,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateProductDto } from '../products/products.dto';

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

export class CreateWishlistDto extends CreateProductDto {
  @IsISO8601({ strict: true })
  @IsFutureDate({ message: 'expiresAt must be in the future' })
  expiresAt: string;

  @IsISO8601({ strict: true })
  startsAt: string;

  @IsBoolean()
  temporaryReserved: boolean;

  @IsObject()
  @Validate(IsNumberMapConstraint)
  availableSizes: Record<string, number>;

  @IsString()
  userId: string;
}

export class UpdateWishlistDto {
  @IsISO8601({ strict: true })
  @IsOptional()
  @IsFutureDate({ message: 'expiresAt must be in the future' })
  expiresAt?: string;

  @IsISO8601({ strict: true })
  @IsOptional()
  @IsFutureDate({ message: 'startsAt must be in the future' })
  startsAt?: string;

  @IsBoolean()
  temporaryReserved: boolean;
}

export class FindAllWishlistDto {
  @IsString()
  @IsOptional()
  userId?: string;

  @IsString()
  @IsOptional()
  search?: string;

  @IsString()
  @IsOptional()
  brand?: string;

  @IsString()
  @IsOptional()
  category?: string;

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
