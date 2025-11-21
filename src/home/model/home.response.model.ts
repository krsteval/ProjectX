import { ApiPropertyOptional } from '@nestjs/swagger';
import { ProductItem } from '../../products/domain/product-item.model';
import { Brand } from '../../brands/domain/brand';

export class HomeResponse {
  @ApiPropertyOptional({
    type: () => [ProductItem],
  })
  products: ProductItem[] | null;
  @ApiPropertyOptional({
    type: () => [Brand],
  })
  brands: Brand[] | null;
}
