import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Product } from './product.schema';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';
import { CreateProductDto } from './products.dto';
import { BrandsService } from '../brands/brands.service';
import { CATEGORIES } from '../categories/consts';
import { Brand } from '../brands/brand.schema';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<Product>,
    private readonly brandService: BrandsService,
  ) {}

  async findAll({
    page = 1,
    limit = 25,
  }: {
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Product>> {
    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      this.productModel.find().sort({ name: 1 }).skip(skip).limit(limit).exec(),
      this.productModel.countDocuments(),
    ]);

    return {
      data: products,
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
  }): Promise<ServiceResponseArray<Product>> {
    const skip = (page - 1) * limit;
    const query = { name: { $regex: new RegExp(name, 'i') } };

    const [products, total] = await Promise.all([
      this.productModel
        .find(query)
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.productModel.countDocuments(query),
    ]);

    return {
      data: products,
      total,
      page,
      limit,
    };
  }

  async findById(id: Types.ObjectId): Promise<ServiceResponseObject<Product>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Product not found');
    }

    const product = await this.productModel.findById(id).exec();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      data: product,
    };
  }

  async create(
    data: CreateProductDto,
  ): Promise<ServiceResponseObject<Product>> {
    const { brandId } = data;
    let brand: ServiceResponseObject<Brand>;

    try {
      // Will throw an error if the brand is not found
      brand = await this.brandService.findById(brandId);
    } catch (error) {
      throw new BadRequestException('Invalid brand');
    }

    const existingProduct = await this.productModel.findOne({
      name: { $regex: `^${data.name}$`, $options: 'i' },
    });

    if (existingProduct) {
      throw new ConflictException('Product already exists');
    }

    const newProductData = {
      ...data,
      brandName: brand.data.name,
      categoryName: CATEGORIES[data.categoryId].name,
    };

    const product = new this.productModel(newProductData);
    return { data: await product.save() };
  }

  async deleteById(id: Types.ObjectId): Promise<void> {
    await this.productModel.deleteOne({ _id: id }).exec();
  }
}
