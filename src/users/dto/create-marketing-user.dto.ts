import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional } from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';
import { lowerCaseTransformer } from '../../utils/transformers/lower-case.transformer';

export class CreateMarketingUserDto {
  @ApiProperty({ example: 'John' })
  @IsNotEmpty()
  firstName: string | null;

  @ApiProperty({ example: 'Doe' })
  @IsNotEmpty()
  lastName: string | null;

  @ApiProperty({ example: '+389211111' })
  @IsNotEmpty()
  phone: string | null;

  @ApiProperty({ example: 'test1@example.com' })
  @Transform(lowerCaseTransformer)
  @IsNotEmpty()
  @IsEmail()
  email: string | null;

  @ApiProperty({ example: 'Macedonia' })
  @IsNotEmpty()
  country: string | null;

  @ApiProperty({ example: 'Gucci, LV, Dior, etc.' })
  favoriteProduct: string | null;

  @ApiPropertyOptional({
    type: () => FileDto,
    example: { id: '66a252f2a23abeec46522f82' },
  })
  @IsOptional()
  photo?: FileDto | null;
}
