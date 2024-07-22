import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { FavProductRepository } from './infrastructure/persistence/fav-product.repository';
import { IPaginationOptions } from '../utils/types/pagination-options';
import { SortFavProductDto } from './dto/query-fav-products.dto';
import { FavProductItem } from './domain/fav-product-item.model';
import { CreateFavProductDto } from './dto/create-fav-product.dto';
import { NullableType } from '../utils/types/nullable.type';
import { EntityCondition } from '../utils/types/entity-condition.type';

@Injectable()
export class FavProductService {
  constructor(private readonly favProductRepository: FavProductRepository) {}

  findAll({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortFavProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<FavProductItem[]> {
    return this.favProductRepository.findManyWithPagination({
      sortOptions,
      paginationOptions,
      userId,
    });
  }

  findOne(
    fields: EntityCondition<FavProductItem>,
  ): Promise<NullableType<FavProductItem>> {
    return this.favProductRepository.findOne(fields);
  }

  async create(createProfileDto: CreateFavProductDto): Promise<FavProductItem> {
    return this.favProductRepository.create(createProfileDto);
  }

  async update(
    id: string | number,
    productDto: CreateFavProductDto,
  ): Promise<NullableType<FavProductItem>> {
    const currentProduct = await this.favProductRepository.findOne({
      id: id,
    });

    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Fav Product not found.',
      });
    }

    await this.favProductRepository.update(id, productDto);

    return this.favProductRepository.findOne({
      id: id,
    });
  }
}
