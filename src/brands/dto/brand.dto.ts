import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class BrandDto {
  @ApiProperty()
  @IsString()
  id: string;
  @IsString()
  name: string;
}
