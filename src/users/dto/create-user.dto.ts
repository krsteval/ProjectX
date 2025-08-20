import { Transform, Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';
import { RoleDto } from '../../roles/dto/role.dto';
import { StatusDto } from '../../statuses/dto/status.dto';
import { lowerCaseTransformer } from '../../utils/transformers/lower-case.transformer';
import { CreateBrandDto } from '../../v2/brands/brands.dto';

export class CreateUserDto {
  @ApiProperty({ example: 'test1@example.com' })
  @Transform(lowerCaseTransformer)
  @IsNotEmpty()
  @IsEmail()
  email: string | null;

  @ApiProperty()
  @MinLength(6)
  password?: string;

  provider?: string;

  socialId?: string | null;

  @ApiProperty({ example: 'John' })
  @IsNotEmpty()
  firstName: string | null;

  @ApiProperty({ example: 'Doe' })
  @IsNotEmpty()
  lastName: string | null;

  @ApiPropertyOptional({ type: () => FileDto })
  @IsOptional()
  photo?: FileDto | null;

  @ApiPropertyOptional({ type: RoleDto })
  @IsOptional()
  @Type(() => RoleDto)
  role?: RoleDto | null;

  @ApiPropertyOptional({ type: StatusDto })
  @IsOptional()
  @Type(() => StatusDto)
  status?: StatusDto;

  @ApiProperty({ example: 'Address Line 1' })
  address?: string | null;

  @ApiProperty({ example: 'Address Line 2' })
  address2?: string | null;

  @ApiProperty({ example: 'Macedonia' })
  country?: string | null;

  gender?: string | null;
  city?: string | null;

  state?: string | null;

  postalCode?: string | null;

  @ApiProperty({ example: '+389211111' })
  phone?: string | null;

  dateOfBirthday?: Date | null;

  hash?: string | null;

  @ApiPropertyOptional({ example: [CreateBrandDto] })
  @IsArray()
  favoriteBrands?: CreateBrandDto[] | [];

  @ApiPropertyOptional({ example: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] })
  @IsArray()
  preferredSizesTop?: string[] | [];

  @ApiPropertyOptional({ example: ['4', '6'] })
  @IsArray()
  preferredSizesBottoms?: string[] | [];

  @ApiPropertyOptional({ example: ['4', '4.5', '6'] })
  @IsArray()
  preferredSizesShoes?: string[] | [];

  @ApiProperty({ example: 'English (USA)' })
  language?: string | null;

  @ApiProperty({ example: 'United States' })
  region?: string | null;

  @ApiProperty({ example: 'Minimalist' })
  describeYourself?: string | null;

  @ApiPropertyOptional({ example: ['male', 'female'] })
  @IsArray()
  shoppingPreference?: string[] | [];

  @ApiPropertyOptional({ example: 'IOS' })
  @IsString()
  platformType?: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  pushNotification?: boolean;
}
