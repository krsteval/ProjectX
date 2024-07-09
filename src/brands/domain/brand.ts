import { ApiProperty } from '@nestjs/swagger';

export class Brand {
  // @ApiProperty({ example: 'cbcfa8b8-3a25-4adb-a9c6-e325f0d0f3ae' })
  // @Allow()
  id?: string;

  @ApiProperty({ example: 'HUGO' })
  name: string;
}
