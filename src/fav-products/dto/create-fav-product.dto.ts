import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductItem } from '../../products/domain/product-item.model';
import { IsNotEmpty } from 'class-validator';

export class CreateFavProductId {
  @ApiProperty({ example: '66ebe50b9c7f0d26303c194a' })
  @IsNotEmpty()
  id: string;
}

export class CreateFavProductDto {
  @ApiPropertyOptional({
    type: () => [ProductItem],
  })
  products: ProductItem[] | null;

  @ApiPropertyOptional({
    example: '66356edb3ed145c34053fccb',
  })
  userId: number | string;
}
