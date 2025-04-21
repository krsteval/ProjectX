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
import { RoleEnum } from '../../roles/roles.enum';
import { Wishlist } from './wishlist.schema';
import { CreateWishlistDto } from './wishlist.dto';
import { OfferStatusEnum } from '../offers/types';
import { OffersService } from '../offers/offers.service';
import { Offer } from '../offers/offer.schema';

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
    userId: string,
  ): Promise<ServiceResponseObject<Wishlist>> {
    // Check if an offer with the same name (case-insensitive) exists
    const existingOffer = await this.offersService.findAllByIds({
      ids: wishlistDto.offerIds,
    });

    const data: any = [];
    if (existingOffer) {
      // TODO check the once that are exist to be removed
      for (let i = 0; i < existingOffer.data.length; i++) {
        const offer: Offer = existingOffer.data[i].toJSON();
        // Transform into a required object with string keys and number values
        const sizesArray: any = offer.availableSizes; // assume offer.availableSizes is array
        const availableSizes: Record<string, number> = {};

        // transform an array to object correctly first
        sizesArray.forEach(({ size, quantity }) => {
          availableSizes[size] = quantity;
        });

        // Create and save the new wishlist
        const newWishlist = new this.wishlistModel({
          ...offer,
          offerId: offer.id,
          userId,
          temporaryReserved: Object.values(offer.availableSizes).includes(0), // check if we have available size
          availableSizes,
        });

        const dbRecord = await newWishlist.save();
        data.push(dbRecord.toJSON());
      }
    } else {
      throw new NotFoundException(['Wishlist not found']);
    }

    try {
      return { data };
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
