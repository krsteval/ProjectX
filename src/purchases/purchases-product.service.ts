import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PurchasesProductRepository } from './infrastructure/persistence/purchases-product.repository';
import { IPaginationOptions } from '../utils/types/pagination-options';
import { SortPurchasesProductDto } from './dto/query-purchases-products.dto';
import { PurchasesProductItem } from './domain/purchases-product-item.model';
import { CreatePurchasesProductDto } from './dto/create-purchases-product.dto';
import { NullableType } from '../utils/types/nullable.type';
import { EntityCondition } from '../utils/types/entity-condition.type';

@Injectable()
export class PurchasesProductService {
  constructor(
    private readonly purchasesProductRepository: PurchasesProductRepository,
  ) {}

  findAll({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortPurchasesProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<PurchasesProductItem[]> {
    return this.purchasesProductRepository.findManyWithPagination({
      sortOptions,
      paginationOptions,
      userId,
    });
  }

  findOne(
    fields: EntityCondition<PurchasesProductItem>,
  ): Promise<NullableType<PurchasesProductItem>> {
    return this.purchasesProductRepository.findOne(fields);
  }

  async create(
    createProfileDto: CreatePurchasesProductDto,
  ): Promise<PurchasesProductItem> {
    return this.purchasesProductRepository.create(createProfileDto);
  }

  async update(
    id: string | number,
    productDto: CreatePurchasesProductDto,
  ): Promise<NullableType<PurchasesProductItem>> {
    const currentProduct = await this.purchasesProductRepository.findOne({
      id: id,
    });

    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Purchases Product not found.',
      });
    }

    await this.purchasesProductRepository.update(id, productDto);

    return this.purchasesProductRepository.findOne({
      id: id,
    });
  }
}
