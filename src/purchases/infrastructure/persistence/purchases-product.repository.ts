import { DeepPartial } from 'typeorm';
import { EntityCondition } from '../../../utils/types/entity-condition.type';
import { NullableType } from '../../../utils/types/nullable.type';
import { IPaginationOptions } from '../../../utils/types/pagination-options';
import { SortPurchasesProductDto } from '../../dto/query-purchases-products.dto';
import { PurchasesProductItem } from '../../domain/purchases-product-item.model';

export abstract class PurchasesProductRepository {
  abstract create(
    data: Omit<
      PurchasesProductItem,
      'id' | 'createdAt' | 'deletedAt' | 'updatedAt'
    >,
  ): Promise<PurchasesProductItem>;

  abstract findMany(): Promise<PurchasesProductItem[]>;

  abstract findManyWithPagination({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortPurchasesProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<PurchasesProductItem[]>;

  abstract findOne(
    fields: EntityCondition<PurchasesProductItem>,
  ): Promise<NullableType<PurchasesProductItem>>;

  abstract update(
    id: PurchasesProductItem['id'],
    payload: DeepPartial<PurchasesProductItem>,
  ): Promise<PurchasesProductItem | null>;

  abstract softDelete(id: PurchasesProductItem['id']): Promise<void>;
}
