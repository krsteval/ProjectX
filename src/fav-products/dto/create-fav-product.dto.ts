import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProductItem } from '../../products/domain/product-item.model';

export class CreateFavProductDto {
  @ApiPropertyOptional({
    type: () => [ProductItem],
  })
  products: ProductItem[] | null;

  @ApiPropertyOptional({
    example: { userId: '66356edb3ed145c34053fccb' },
  })
  userId: number | string;
}
