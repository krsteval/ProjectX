import { DeepPartial } from 'typeorm';
import { EntityCondition } from '../../../utils/types/entity-condition.type';
import { NullableType } from '../../../utils/types/nullable.type';
import { IPaginationOptions } from '../../../utils/types/pagination-options';
import { ProductItem } from '../../domain/product-item.model';
import {
  FilterProductsDto,
  SortProductDto,
} from '../../dto/query-products.dto';

export abstract class ProductRepository {
  abstract create(
    data: Omit<ProductItem, 'id' | 'createdAt' | 'deletedAt' | 'updatedAt'>,
  ): Promise<ProductItem>;

  abstract findManyWithPagination({
    gender,
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    gender?: string;
    filterOptions?: FilterProductsDto | null;
    sortOptions?: SortProductDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<ProductItem[]>;

  abstract findOne(
    fields: EntityCondition<ProductItem>,
  ): Promise<NullableType<ProductItem>>;

  abstract update(
    id: ProductItem['id'],
    payload: DeepPartial<ProductItem>,
  ): Promise<ProductItem | null>;

  abstract softDelete(id: ProductItem['id']): Promise<void>;

  abstract findAllCategories(genderPreference?: string): Promise<string[]>;
  abstract findAllSubCategories(): Promise<string[]>;
}
