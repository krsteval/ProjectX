import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { ProductItemAvailableSizes } from '../../products/domain/product-item.model';

export class CreateProductBagDto {
  @ApiProperty({ example: '66ebe50b9c7f0d26303c194a' })
  @IsNotEmpty()
  id: string;

  @ApiPropertyOptional({ example: '66ebe50b9c7f0d26303c194a' })
  bucketItemId: string;

  @ApiProperty({
    type: ProductItemAvailableSizes,
    example: [
      {
        size: 'S',
        available: 4,
      },
    ],
  })
  @Type(() => ProductItemAvailableSizes)
  selectedSize: ProductItemAvailableSizes[];
}
