import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { ProductItemAvailableSizes } from '../../products/domain/product-item.model';

export class CreateProductBagDto {
  @ApiProperty({ example: 'test' })
  @IsNotEmpty()
  id: string;

  @ApiPropertyOptional({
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
