// create a service for the offers

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer } from './offer.schema';
import { OfferStatusEnum } from './types';
import { Product } from '../products/product.schema';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';
import { CreateOfferDto } from './offers.dto';
import { BrandsService } from '../brands/brands.service';
import { CATEGORIES } from '../categories/consts';

@Injectable()
export class OffersService {
  constructor(
    @InjectModel(Offer.name) private offerModel: Model<Offer>,
    private readonly brandService: BrandsService,
  ) {}

  async create(
    offerData: CreateOfferDto,
  ): Promise<ServiceResponseObject<Offer>> {
    const { brandId, categoryId } = offerData;
    let brand;

    try {
      // Will throw an error if the brand is not found
      brand = await this.brandService.findById(brandId);
    } catch (error) {
      throw new BadRequestException('Invalid brand');
    }

    const existingOffer = await this.offerModel.findOne({
      name: { $regex: `^${offerData.name}$`, $options: 'i' },
    });

    // If the offer already exists and is active, throw an error
    if (existingOffer && existingOffer.status === OfferStatusEnum.ACTIVE) {
      throw new ConflictException('Offer is already active');
    }

    const status = OfferStatusEnum.ACTIVE;
    const newOffer = new this.offerModel({
      ...offerData,
      status,
      brandName: brand.data.name,
      categoryName: CATEGORIES[categoryId].name,
    });

    return { data: await newOffer.save() };
  }

  async findAll({
    search,
    brand,
    category,
    status,
    page = 1,
    limit = 25,
  }: {
    search?: string;
    brand?: string;
    category?: string;
    status?: OfferStatusEnum;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Product>> {
    const skip = (page - 1) * limit;
    let query = {};

    // If search is provided, add a query to the search
    if (search && search.length > 0) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { brandName: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
        ],
      };
    }

    if (status) {
      query = {
        ...query,
        status,
      };
    }

    if (brand) {
      query = {
        ...query,
        brandName: brand,
      };
    }

    if (category) {
      query = {
        ...query,
        categoryName: category,
      };
    }

    console.log(query, skip, limit, page);

    const [offers, total] = await Promise.all([
      this.offerModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.offerModel.countDocuments(query),
    ]);

    console.log(offers, total);

    return {
      data: offers,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<ServiceResponseObject<Offer>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Offer not found');
    }

    const offer = await this.offerModel.findById(id);

    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    return { data: offer };
  }

  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  // DO NOT USE THIS METHOD, IT IS ONLY FOR TESTING PURPOSES
  async deleteById(id: Types.ObjectId): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Offer not found');
    }

    await this.offerModel.findByIdAndDelete(id);
  }
}
