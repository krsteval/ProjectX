import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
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
    page = 1,
    limit = 25,
  }: {
    page: number;
    limit: number;
  }): Promise<ServiceResponseArray<Brand>> {
    const skip = (page - 1) * limit;
    const [brands, total] = await Promise.all([
      this.brandModel.find().sort({ name: 1 }).skip(skip).limit(limit).exec(),
      this.brandModel.countDocuments(),
    ]);

    return {
      data: brands,
      total,
      page,
      limit,
    };
  }

  async findAllByName({
    name,
    page = 1,
    limit = 25,
  }: {
    name: string;
    page: number;
    limit: number;
  }): Promise<ServiceResponseArray<Brand>> {
    const skip = (page - 1) * limit;
    const [brands, total] = await Promise.all([
      this.brandModel
        .find({
          $text: { $search: `"${name}"` },
        })
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.brandModel.countDocuments({
        $text: { $search: `"${name}"` },
      }),
    ]);

    return {
      data: brands,
      total,
      page,
      limit,
    };
  }

  async findById(
    id: Types.ObjectId | string,
  ): Promise<ServiceResponseObject<Brand>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Brand not found');
    }

    const brand = await this.brandModel.findById(id).exec();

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
      throw new ConflictException('Brand already exists');
    }

    const brand = new this.brandModel(data);
    return { data: await brand.save() };
  }

  async deleteById(id: Types.ObjectId): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Brand not found');
    }

    await this.brandModel.deleteOne({ _id: id }).exec();
  }
}
