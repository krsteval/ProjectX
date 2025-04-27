import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Brand } from './brand.schema';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';

@Injectable()
export class BrandsService {
  constructor(
    @InjectModel(Brand.name)
    private brandModel: Model<Brand>,
  ) {}

  async findAll({
    search,
    page = 1,
    limit = 25,
  }: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Brand>> {
    const skip = (page - 1) * limit;
    let query = {};

    if (search && search.length > 0) {
      query = { name: { $regex: search, $options: 'i' } };
    }

    const [brands, total] = await Promise.all([
      this.brandModel
        .find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.brandModel.countDocuments(query),
    ]);

    return {
      data: brands,
      total,
      page,
      limit,
    };
  }

  async findAllHome({
    page = 1,
    limit = 10,
  }: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<Brand[]> {
    const skip = (page - 1) * limit;
    const query = {};
    const brands = await this.brandModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    return brands.map((brand) => ({
      ...brand,
      _id: brand._id.toString(),
      id: brand._id.toString(),
    }));
  }

  async findById(
    id: Types.ObjectId | string,
  ): Promise<ServiceResponseObject<Brand>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['brand not found']);
    }

    const brand = await this.brandModel.findById(id).exec();

    if (!brand) {
      throw new NotFoundException(['brand not found']);
    }
    return {
      data: brand,
    };
  }

  async findAllByIds(ids: string[]): Promise<ServiceResponseArray<Brand>> {
    const brands = await this.brandModel
      .find({
        _id: { $in: ids },
      })
      .exec();

    return {
      data: brands,
      total: brands.length,
      page: 1,
      limit: brands.length,
    };
  }

  async updateById(
    id: Types.ObjectId | string,
    data: Partial<Brand>,
  ): Promise<ServiceResponseObject<Brand>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Brand not found');
    }

    const brand = await this.brandModel
      .findByIdAndUpdate(id, data, { new: true })
      .exec();

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
    return {
      data: brand,
    };
  }

  async create(data: Partial<Brand>): Promise<ServiceResponseObject<Brand>> {
    const existingBrand = await this.brandModel.findOne({
      name: { $regex: `^${data.name}$`, $options: 'i' },
    });

    if (existingBrand) {
      throw new ConflictException(['brand already exists']);
    }

    const brand = new this.brandModel(data);
    return { data: await brand.save() };
  }

  async deleteById(id: Types.ObjectId): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['brand not found']);
    }

    await this.brandModel.deleteOne({ _id: id }).exec();
  }
}
