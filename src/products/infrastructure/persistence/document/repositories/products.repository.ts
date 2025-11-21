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
    private readonly productModel: Model<ProductSchemaClass>,
  ) {}

  async create(data: ProductItem): Promise<ProductItem> {
    const persistenceModel = ProductMapper.toPersistence(data);
    const createdUser = new this.productModel(persistenceModel);
    const userObject = await createdUser.save();
    return ProductMapper.toDomain(userObject);
  }

  async findAllCategories(genderPreference?: string): Promise<string[]> {
    let rez: any;
    if (
      genderPreference?.toLowerCase() === 'male' ||
      genderPreference?.toLowerCase() === 'female' ||
      genderPreference?.toLowerCase() === 'unisex'
    ) {
      rez = await this.productModel.aggregate([
        {
          $match: {
            gender: genderPreference,
          },
        },
        {
          $group: {
            _id: {
              masterCategory: '$masterCategory',
            },
          },
        },
        {
          $project: {
            _id: 0,
            masterCategory: '$_id.masterCategory',
          },
        },
      ]);
    } else {
      rez = await this.productModel.aggregate([
        {
          $group: {
            _id: {
              masterCategory: '$masterCategory',
            },
          },
        },
        {
          $project: {
            _id: 0,
            masterCategory: '$_id.masterCategory',
          },
        },
      ]);
    }
    return rez.map((x) => x.masterCategory);
  }

  async findAllSubCategories(): Promise<string[]> {
    const kk: any = await this.productModel.aggregate([
      {
        $group: {
          _id: {
            subCategory: '$subCategory',
          },
        },
      },
      {
        $project: {
          _id: 0,
          subCategory: '$_id.subCategory',
        },
      },
    ]);
    return kk.map((x) => x.subCategory);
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
    if (Array.isArray(filterOptions?.brands) && filterOptions?.brands?.length) {
      where['brand.id'] = {
        $in: filterOptions.brands.map((brand) => brand.id),
      };
    } else if (filterOptions?.brands?.length) {
      const brands: any = filterOptions.brands;
      where['brand.id'] = {
        $in: brands.split(','),
      };
    }
    if (filterOptions?.name) {
      where['productDisplayName'] = {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        $regex: new RegExp(filterOptions.name),
        $options: 'i',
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
      where['baseColour'] = {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        $in: filterOptions.color.split(','),
      };
    }

    if (filterOptions?.category && filterOptions?.category?.length) {
      where['masterCategory'] = {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        $in: filterOptions.category.split(','),
      };
    }

    if (filterOptions?.subCategory && filterOptions?.subCategory?.length) {
      where['subCategory'] = {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        $regex: filterOptions.subCategory,
        $options: 'i',
      };
    }

    if (gender) {
      where['gender'] = gender;
    }

    const userObjects = await this.productModel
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

    return userObjects
      .filter((item) => new Date(item.dateOfExpiration) > new Date())
      .map((userObject) => ProductMapper.toDomain(userObject));
  }

  async findOne(
    fields: EntityCondition<ProductItem>,
  ): Promise<NullableType<ProductItem>> {
    if (fields.id) {
      const userObject = await this.productModel.findById(fields.id);
      return userObject ? ProductMapper.toDomain(userObject) : null;
    }

    const userObject = await this.productModel.findOne(fields);
    return userObject ? ProductMapper.toDomain(userObject) : null;
  }

  async update(
    id: ProductItem['id'],
    payload: Partial<ProductItem>,
  ): Promise<ProductItem | null> {
    const clonedPayload = { ...payload };
    delete clonedPayload.id;

    const filter = { _id: id };
    const userObject = await this.productModel.findOneAndUpdate(
      filter,
      clonedPayload,
    );

    return userObject ? ProductMapper.toDomain(userObject) : null;
  }

  async softDelete(id: ProductItem['id']): Promise<void> {
    await this.productModel.deleteOne({
      _id: id,
    });
  }
}
