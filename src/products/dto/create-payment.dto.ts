import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class CreatePaymentDto {
  @ApiProperty({ example: 'price_1QH31cJvyy6aJECQ1WITmRVz' })
  @IsNotEmpty()
  productId: string;
}
