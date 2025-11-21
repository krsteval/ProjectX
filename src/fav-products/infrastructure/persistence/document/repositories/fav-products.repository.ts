import { Injectable } from '@nestjs/common';

import { NullableType } from '../../../../../utils/types/nullable.type';
import { FavProductRepository } from '../../fav-product.repository';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EntityCondition } from '../../../../../utils/types/entity-condition.type';
import { IPaginationOptions } from '../../../../../utils/types/pagination-options';
import { SortFavProductDto } from '../../../../dto/query-fav-products.dto';
import { FavProductMapper } from '../mappers/fav-product.mapper';
import { FavProductItem } from '../../../../domain/fav-product-item.model';
import { FavProductSchemaClass } from '../entities/fav-product.schema';

@Injectable()
export class FavProductsDocumentRepository implements FavProductRepository {
  constructor(
    @InjectModel(FavProductSchemaClass.name)
    private readonly favProductModel: Model<FavProductSchemaClass>,
  ) {}

  async create(data: FavProductItem): Promise<FavProductItem> {
    const persistenceModel = FavProductMapper.toPersistence(data);
    const createdUser = new this.favProductModel(persistenceModel);
    const userObject = await createdUser.save();
    return FavProductMapper.toDomain(userObject);
  }

  async findManyWithPagination({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortFavProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<FavProductItem[]> {
    const where: EntityCondition<FavProductItem> = {};
    if (userId) {
      where['userId'] = userId;
    }
    // if (filterOptions?.color && filterOptions?.color?.length) {
    //   where['baseColour'] = { $regex: filterOptions.color, $options: 'i' };
    // }

    const userObjects = await this.favProductModel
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

    return userObjects.map((userObject) =>
      FavProductMapper.toDomain(userObject),
    );
  }

  async findOne(
    fields: EntityCondition<FavProductItem>,
  ): Promise<NullableType<FavProductItem>> {
    if (fields.id) {
      const userObject = await this.favProductModel.findById(fields.id);
      return userObject ? FavProductMapper.toDomain(userObject) : null;
    }

    const userObject = await this.favProductModel.findOne(fields);
    return userObject ? FavProductMapper.toDomain(userObject) : null;
  }

  async update(
    id: FavProductItem['id'],
    payload: Partial<FavProductItem>,
  ): Promise<FavProductItem | null> {
    const clonedPayload = { ...payload };
    delete clonedPayload.id;

    const filter = { _id: id };
    const userObject = await this.favProductModel.findOneAndUpdate(
      filter,
      clonedPayload,
    );

    return userObject ? FavProductMapper.toDomain(userObject) : null;
  }

  async softDelete(id: FavProductItem['id']): Promise<void> {
    await this.favProductModel.deleteOne({
      _id: id,
    });
  }
}
