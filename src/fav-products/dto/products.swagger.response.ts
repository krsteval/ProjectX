import { CreateFavProductDto } from './create-fav-product.dto';
import { ApiProperty } from '@nestjs/swagger';

export class InfinityPaginationProducts {
  @ApiProperty({
    type: () => [CreateFavProductDto],
  })
  data: CreateFavProductDto[];
}
