import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { FileDto } from '../../files/dto/file.dto';

export class Brand {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty({ example: 'HUGO' })
  name: string;

  @ApiPropertyOptional({
    type: () => String,
    example: 'bla bla',
  })
  description?: string;

  @ApiPropertyOptional({
    type: () => String,
    example: 'All/Male/Female/Unisex',
    default: 'All',
  })
  genderPreference?: string;

  @ApiProperty({
    type: () => FileDto,
    example: { id: '66356edb3ed145c34053fccb' },
  })
  photo?: FileDto | null;

  @ApiPropertyOptional()
  priority: number;
}

export class BrandLink {
  path: string;
  isActive: boolean;
}

export class BrandMetadata {
  referenceType: string;
  referenceId: string;
  trackingValue: string;
}
