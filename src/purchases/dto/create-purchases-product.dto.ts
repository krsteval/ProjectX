import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PurchasesProducts } from '../domain/purchases-product-item.model';
import { IsNotEmpty } from 'class-validator';

export class CreatePurchasesProductDto {
  @ApiPropertyOptional({
    type: () => [PurchasesProducts],
  })
  purchasesProducts: PurchasesProducts[] | null;

  @ApiPropertyOptional({
    example: '66356edb3ed145c34053fccb',
  })
  userId: number | string;

  @ApiProperty({ example: '2024-05-02T23:33:23.971Z' })
  @IsNotEmpty()
  dateOfExpiration: Date;

  @ApiProperty({ example: 1200 })
  totalAmount: number;
}
