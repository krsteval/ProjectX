import {
  IsArray,
  IsBoolean,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  registerDecorator,
  ValidationOptions,
} from 'class-validator';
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
export class SelectSizesDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  size: string;
  @ApiProperty({ default: 1 })
  @IsNumber()
  quantity: number;
}

export class UserBagDto {
  bagId: string;
  selectedSizes: SelectSizesDto[];
}
export class CreateUserBagsDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  offerId: string;

  @ApiProperty({ type: [SelectSizesDto] })
  @IsArray()
  selectedSizes: SelectSizesDto[];
}

export class UpdateUserBagDto {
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

export class FindAllUserBagDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  userId?: string;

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
