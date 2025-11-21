import { CreateProductDto } from './create-product.dto';
import { ApiProperty } from '@nestjs/swagger';

export class InfinityPaginationProducts {
  @ApiProperty({
    type: () => [CreateProductDto],
  })
  data: CreateProductDto[];
  @ApiProperty()
  hasNextPage: boolean;
}
