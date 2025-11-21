import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { BrandMapper } from '../mappers/brand.mapper';
import { EntityCondition } from '../../../../../utils/types/entity-condition.type';
import { NullableType } from '../../../../../utils/types/nullable.type';
import { BrandSchemaClass } from '../entities/brand.schema';
import { Brand } from '../../../../domain/brand';
import { BrandRepository } from '../../brand.repository';

@Injectable()
export class BrandDocumentRepository implements BrandRepository {
  constructor(
    @InjectModel(BrandSchemaClass.name)
    private brandModel: Model<BrandSchemaClass>,
  ) {}

  async create(data: Omit<Brand, 'id'>): Promise<Brand> {
    const persistenceModel = BrandMapper.toPersistence(data);
    const createdBrand = new this.brandModel(persistenceModel);
    const fileObject = await createdBrand.save();
    return BrandMapper.toDomain(fileObject);
  }

  async findOne(fields: EntityCondition<Brand>): Promise<NullableType<Brand>> {
    if (fields.id) {
      const fileObject = await this.brandModel.findById(fields.id);
      return fileObject ? BrandMapper.toDomain(fileObject) : null;
    }

    const fileObject = await this.brandModel.findOne(fields);
    return fileObject ? BrandMapper.toDomain(fileObject) : null;
  }

  async findAllHome(): Promise<NullableType<Brand[]>> {
    const brandObjects = await this.brandModel
      .find({})
      .sort({ priority: -1 })
      .limit(5);
    return brandObjects.map((brandObject) => BrandMapper.toDomain(brandObject));
  }

  async findAllGenderPreference(
    genderPreference: Brand['genderPreference'],
  ): Promise<NullableType<Brand[]>> {
    const brandObjects = await this.brandModel.find({ genderPreference });

    return brandObjects.map((brandObject) => BrandMapper.toDomain(brandObject));
  }

  async findAllGenderPreferenceByName(
    name: Brand['name'],
    genderPreference: Brand['genderPreference'],
  ): Promise<NullableType<Brand[]>> {
    const brandObjects = await this.brandModel.find({
      genderPreference,
      name: {
        $regex: new RegExp(name),
        $options: 'i',
      },
    });

    return brandObjects.map((brandObject) => BrandMapper.toDomain(brandObject));
  }

  async findAll(): Promise<NullableType<Brand[]>> {
    const brandObjects = await this.brandModel.find({});

    return brandObjects.map((brandObject) => BrandMapper.toDomain(brandObject));
  }

  async softDelete(id: Brand['id']): Promise<void> {
    await this.brandModel.deleteOne({
      _id: id,
    });
  }
}
