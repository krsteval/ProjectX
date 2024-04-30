import { FileType } from '../../files/domain/file';
import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Brand {
  @ApiProperty()
  @IsNumber()
  id: number | string;
  suggestionType: string;
  name: string;
  description: string;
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
