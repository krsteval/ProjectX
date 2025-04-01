import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';
import { BrandsService } from '../brands/brands.service';
import { CATEGORIES } from '../categories/consts';
import { RoleEnum } from '../../roles/roles.enum';
import { Wishlist } from './wishlist.schema';
import { CreateWishlistDto } from './wishlist.dto';
import { OfferStatusEnum } from '../offers/types';
import { OffersService } from '../offers/offers.service';

@Injectable()
export class WishlistService {
  constructor(
    @InjectModel(Wishlist.name) private wishlistModel: Model<Wishlist>,
    private readonly brandService: BrandsService,
    private readonly offersService: OffersService,
  ) {}

  // FIRST CREATE A PRODUCT AND THEN CREATE AN OFFER BASED ON THAT PRODUCT
  // DO NOT CREATE AN OFFER WITHOUT A PRODUCT AS IT WILL NOT BE ABLE TO BE UPDATED
  async create(
    wishlistDto: CreateWishlistDto,
  ): Promise<ServiceResponseObject<Wishlist>> {
    const { brandId, categoryId, availableSizes, sizes } = wishlistDto;
    // Retrieve brand or throw error if not found
    const brand = await this.brandService.findById(brandId).catch(() => {
      throw new BadRequestException(['invalid brand']);
    });

    // Check if an offer with the same name (case-insensitive) exists
    const existingOffer = await this.offersService.findAll({
      role: RoleEnum.user,
      search: wishlistDto.name,
    });

    if (existingOffer && existingOffer.data.length > 0) {
      wishlistDto.temporaryReserved = true;
    }
    // check if there is a availableSizes key with value > 0
    const hasAvailableSizes = Object.values(availableSizes).some(
      (quantity) => typeof quantity === 'number' && quantity > 0,
    );

    if (!hasAvailableSizes) {
      throw new BadRequestException([
        'at least one size must have quantity > 0',
      ]);
    }
    const formattedAvailableSizes = sizes.reduce((acc, size) => {
      acc[size] = availableSizes[size] || 0;
      return acc;
    }, {});

    // Create and save the new wishlist
    const newWishlist = new this.wishlistModel({
      ...wishlistDto,
      brandName: brand.data.name,
      categoryName: CATEGORIES[categoryId].name,
      availableSizes: formattedAvailableSizes,
    });

    try {
      return { data: await newWishlist.save() };
    } catch (error) {
      console.log('error creating wishlist item', error);
      throw new BadRequestException([error.message]);
    }
  }

  async findAll({
    search,
    brand,
    category,
    status,
    page = 1,
    limit = 25,
    role,
  }: {
    search?: string;
    brand?: string;
    category?: string;
    status?: OfferStatusEnum;
    page?: number;
    limit?: number;
    role?: RoleEnum;
  }): Promise<ServiceResponseArray<Wishlist>> {
    // If the role is user, only return active offers
    if (role === RoleEnum.user) {
      status = OfferStatusEnum.ACTIVE;
    }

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

    query = {
      ...query,
      ...(status && { status }),
      ...(brand && { brandName: brand }),
      ...(category && { categoryName: category }),
    };

    const [wishlists, total] = await Promise.all([
      this.wishlistModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.wishlistModel.countDocuments(query),
    ]);

    return {
      data: wishlists,
      total,
      page,
      limit,
    };
  }

  async findOne(query: {
    id: string;
    role: RoleEnum;
  }): Promise<ServiceResponseObject<Wishlist>> {
    const { id, role } = query;

    // If the role is user, only return active offer
    const status = role === RoleEnum.user ? OfferStatusEnum.ACTIVE : undefined;

    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Wishlist not found']);
    }

    const wishlist = await this.wishlistModel.findOne({
      _id: id,
      ...(status && { status }),
    });

    if (!wishlist) {
      throw new NotFoundException(['Wishlist not found']);
    }

    return { data: wishlist };
  }

  async findAllByUserId({
    userId,
    search,
    brand,
    category,
    page = 1,
    limit = 25,
  }: {
    userId?: string;
    search?: string;
    brand?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Wishlist>> {
    if (!userId || !Types.ObjectId.isValid(userId)) {
      throw new NotFoundException(['User not found']);
    }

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

    query = {
      ...query,
      ...(brand && { brandName: brand }),
      ...(category && { categoryName: category }),
      ...{ userId },
    };

    const [wishlists, total] = await Promise.all([
      this.wishlistModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.wishlistModel.countDocuments(query),
    ]);

    return {
      data: wishlists,
      total,
      page,
      limit,
    };
  }
}
