import { DeepPartial } from 'typeorm';
import { EntityCondition } from '../../../utils/types/entity-condition.type';
import { NullableType } from '../../../utils/types/nullable.type';
import { IPaginationOptions } from '../../../utils/types/pagination-options';
import { SortFavProductDto } from '../../dto/query-fav-products.dto';
import { FavProductItem } from '../../domain/fav-product-item.model';

export abstract class FavProductRepository {
  abstract create(
    data: Omit<FavProductItem, 'id' | 'createdAt' | 'deletedAt' | 'updatedAt'>,
  ): Promise<FavProductItem>;

  abstract findManyWithPagination({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortFavProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<FavProductItem[]>;

  abstract findOne(
    fields: EntityCondition<FavProductItem>,
  ): Promise<NullableType<FavProductItem>>;

  abstract update(
    id: FavProductItem['id'],
    payload: DeepPartial<FavProductItem>,
  ): Promise<FavProductItem | null>;

  abstract softDelete(id: FavProductItem['id']): Promise<void>;
}
