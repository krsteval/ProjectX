import { Injectable } from '@nestjs/common';

import { NullableType } from '../../../../../utils/types/nullable.type';
import { PurchasesProductRepository } from '../../purchases-product.repository';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EntityCondition } from '../../../../../utils/types/entity-condition.type';
import { IPaginationOptions } from '../../../../../utils/types/pagination-options';
import { SortPurchasesProductDto } from '../../../../dto/query-purchases-products.dto';
import { PurchasesProductMapper } from '../mappers/purchases-product.mapper';
import { PurchasesProductItem } from '../../../../domain/purchases-product-item.model';
import { PurchasesProductSchemaClass } from '../entities/purchases-product.schema';

@Injectable()
export class FavProductsDocumentRepository
  implements PurchasesProductRepository
{
  constructor(
    @InjectModel(PurchasesProductSchemaClass.name)
    private readonly usersModel: Model<PurchasesProductSchemaClass>,
  ) {}

  async create(data: PurchasesProductItem): Promise<PurchasesProductItem> {
    const persistenceModel = PurchasesProductMapper.toPersistence(data);
    const createdUser = new this.usersModel(persistenceModel);
    const userObject = await createdUser.save();
    return PurchasesProductMapper.toDomain(userObject);
  }

  async findManyWithPagination({
    sortOptions,
    paginationOptions,
  }: {
    sortOptions?: SortPurchasesProductDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<PurchasesProductItem[]> {
    const where: EntityCondition<PurchasesProductItem> = {};
    // if (filterOptions?.color && filterOptions?.color?.length) {
    //   where['baseColour'] = { $regex: filterOptions.color, $options: 'i' };
    // }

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

    return userObjects.map((userObject) =>
      PurchasesProductMapper.toDomain(userObject),
    );
  }

  async findOne(
    fields: EntityCondition<PurchasesProductItem>,
  ): Promise<NullableType<PurchasesProductItem>> {
    if (fields.id) {
      const userObject = await this.usersModel.findById(fields.id);
      return userObject ? PurchasesProductMapper.toDomain(userObject) : null;
    }

    const userObject = await this.usersModel.findOne(fields);
    return userObject ? PurchasesProductMapper.toDomain(userObject) : null;
  }

  async update(
    id: PurchasesProductItem['id'],
    payload: Partial<PurchasesProductItem>,
  ): Promise<PurchasesProductItem | null> {
    const clonedPayload = { ...payload };
    delete clonedPayload.id;

    const filter = { _id: id };
    const userObject = await this.usersModel.findOneAndUpdate(
      filter,
      clonedPayload,
    );

    return userObject ? PurchasesProductMapper.toDomain(userObject) : null;
  }

  async softDelete(id: PurchasesProductItem['id']): Promise<void> {
    await this.usersModel.deleteOne({
      _id: id,
    });
  }
}
