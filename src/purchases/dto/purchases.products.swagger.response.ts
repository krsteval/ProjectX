import { CreatePurchasesProductDto } from './create-purchases-product.dto';
import { ApiProperty } from '@nestjs/swagger';

export class InfinityPaginationProducts {
  @ApiProperty({
    type: () => [CreatePurchasesProductDto],
  })
  data: CreatePurchasesProductDto[];
}
