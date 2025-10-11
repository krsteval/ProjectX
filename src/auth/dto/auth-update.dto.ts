import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  MinLength,
} from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';
import { CreateBrandDto } from '../../v2/brands/brands.dto';

export class AuthUpdateDto {
  @ApiPropertyOptional({ type: () => FileDto })
  @IsOptional()
  photo?: FileDto | null;

  @ApiPropertyOptional({ example: 'John' })
  @IsOptional()
  @IsNotEmpty({ message: 'Must not be empty' })
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @IsOptional()
  @IsNotEmpty({ message: 'Must not be empty' })
  lastName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty({ message: 'Must not be empty' })
  oldPassword?: string;

  @ApiProperty({ example: 'Address Line 1' })
  address?: string | null;

  @ApiProperty({ example: 'Address Line 2' })
  address2?: string | null;

  @ApiPropertyOptional({ example: 'London' })
  city?: string | null;

  @ApiPropertyOptional({ example: 'UK' })
  state?: string | null;

  @ApiPropertyOptional({ example: '123' })
  postalCode?: string | null;

  @ApiProperty({ example: '+389211111' })
  phone?: string | null;

  @ApiProperty({ example: 'Macedonia' })
  country?: string | null;

  dateOfBirthday?: Date | null;

  @ApiProperty({ example: 'male/female/unisex' })
  @IsNotEmpty()
  gender: string;

  @ApiPropertyOptional({ example: [CreateBrandDto] })
  @IsArray()
  favoriteBrands: [CreateBrandDto] | [];

  @ApiPropertyOptional({ example: ['male', 'female'], default: [] })
  @IsArray()
  shoppingPreference?: [string];

  @ApiPropertyOptional({ example: 'Minimalist' })
  describeYourself?: string;

  @ApiPropertyOptional({ example: 'English (USA)' })
  language?: string;

  @ApiPropertyOptional({ example: 'United States' })
  region?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  additionalSteps: boolean;
}
