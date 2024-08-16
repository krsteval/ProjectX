import { Injectable } from '@nestjs/common';

import { NullableType } from '../../../../../utils/types/nullable.type';
import { ProductRepository } from '../../product.repository';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EntityCondition } from '../../../../../utils/types/entity-condition.type';
import { IPaginationOptions } from '../../../../../utils/types/pagination-options';
import { ProductItem } from '../../../../domain/product-item.model';
import { ProductSchemaClass } from '../entities/product.schema';
import {
  FilterProductsDto,
  SortProductDto,
} from '../../../../dto/query-products.dto';
import { ProductMapper } from '../mappers/product.mapper';

@Injectable()
export class ProductsDocumentRepository implements ProductRepository {
  constructor(
    @InjectModel(ProductSchemaClass.name)
    private readonly usersModel: Model<ProductSchemaClass>,
  ) {}

  async create(data: ProductItem): Promise<ProductItem> {
    const persistenceModel = ProductMapper.toPersistence(data);
    const createdUser = new this.usersModel(persistenceModel);
    const userObject = await createdUser.save();
    return ProductMapper.toDomain(userObject);
  }

  async findManyWithPagination({
    gender,
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    gender?: string;
    filterOptions?: FilterProductsDto | null;
    sortOptions?: SortProductDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<ProductItem[]> {
    const where: EntityCondition<ProductItem> = {};
    if (filterOptions?.brands?.length) {
      where['brand.id'] = {
        $in: filterOptions.brands.map((brand) => brand.id),
      };
    }
    if (filterOptions?.createdAt) {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      where['createdAt'] = { $gte: filterOptions.createdAt };
    }
    // if (filterOptions?.availableSizes) {
    //   where['availableSizes'] = {
    //     // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    //     // @ts-expect-error
    //     $exists: true,
    //     $ne: [],
    //     $not: { $size: 1 },
    //   };
    // }
    if (filterOptions?.color && filterOptions?.color?.length) {
      // where['baseColour'] = {
      //   $regex: filterOptions.color,
      // };
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      where['baseColour'] = { $regex: filterOptions.color, $options: 'i' };
      // where['baseColour'] = new RegExp(filterOptions.color, 'i');
    }
    if (gender) {
      where['gender'] = gender;
    }

    const userObjects = await this.usersModel
      .find(where)
      .sort(
        sortOptions?.reduce(
          (accumulator, sort) => ({
            ...accumulator,
            [sort.orderBy === 'id' ? '_id' : sort.orderBy]:
              sort.order.toUpperCase() === 'ASC' ? 1 : -1,
          }),
          {},
        ),
      )
      .skip((paginationOptions.page - 1) * paginationOptions.limit)
      .limit(paginationOptions.limit);

    return userObjects.map((userObject) => ProductMapper.toDomain(userObject));
  }

  async findOne(
    fields: EntityCondition<ProductItem>,
  ): Promise<NullableType<ProductItem>> {
    if (fields.id) {
      const userObject = await this.usersModel.findById(fields.id);
      return userObject ? ProductMapper.toDomain(userObject) : null;
    }

    const userObject = await this.usersModel.findOne(fields);
    return userObject ? ProductMapper.toDomain(userObject) : null;
  }

  async update(
    id: ProductItem['id'],
    payload: Partial<ProductItem>,
  ): Promise<ProductItem | null> {
    const clonedPayload = { ...payload };
    delete clonedPayload.id;

    const filter = { _id: id };
    const userObject = await this.usersModel.findOneAndUpdate(
      filter,
      clonedPayload,
    );

    return userObject ? ProductMapper.toDomain(userObject) : null;
  }

  async softDelete(id: ProductItem['id']): Promise<void> {
    await this.usersModel.deleteOne({
      _id: id,
    });
  }
}
