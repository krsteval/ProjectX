import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { FileType } from '../../files/domain/file';

export class Brand {
  @ApiProperty()
  @IsString()
  id: string;

  @ApiProperty({ example: 'HUGO' })
  name: string;
  description?: string;
  link?: BrandLink;
  photo?: FileType | null;
  metadata?: BrandMetadata;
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
