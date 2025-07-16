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
import { RoleEnum } from '../../roles/roles.enum';
import { UserBag } from './user-bag.schema';
import { OfferStatusEnum } from '../offers/types';
import { OffersService } from '../offers/offers.service';
import { Offer } from '../offers/offer.schema';
import { CreateWishlistDto } from '../whishlist/wishlist.dto';

const page = 1;
const limit = 1000;
@Injectable()
export class UserBagService {
  constructor(
    @InjectModel(UserBag.name) private userBagModel: Model<UserBag>,
    private readonly offersService: OffersService,
  ) {}

  // FIRST CREATE A PRODUCT AND THEN CREATE AN OFFER BASED ON THAT PRODUCT
  // DO NOT CREATE AN OFFER WITHOUT A PRODUCT AS IT WILL NOT BE ABLE TO BE UPDATED
  async create(
    wishlistDto: CreateWishlistDto,
    userId: string,
  ): Promise<ServiceResponseArray<UserBag>> {
    // Check if an offer with the same name (case-insensitive) exists
    const existingOffer = await this.offersService.findAllByIds({
      ids: wishlistDto.offerIds,
    });

    if (existingOffer) {
      // TODO check the once that are exist to be removed
      for (let i = 0; i < existingOffer.data.length; i++) {
        const offer: Offer = existingOffer.data[i].toJSON();

        const wishlist = await this.userBagModel.findOne({
          offerId: offer.id,
          userId,
        });

        if (wishlist) {
          continue;
        }

        // Create and save the new wishlist
        const newWishlist = new this.userBagModel({
          ...offer,
          offerId: offer.id,
          offerStatus: offer.status,
          userId,
          temporaryReserved: Object.values(offer.availableSizes).includes(0), // check if we have available size
          availableSizes: offer.availableSizes,
        });

        await newWishlist.save();
      }
    } else {
      throw new NotFoundException(['Offer not found']);
    }

    try {
      const skip = (page - 1) * limit;

      const [wishlists, total] = await Promise.all([
        this.userBagModel
          .find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        this.userBagModel.countDocuments({ userId }),
      ]);
      return {
        data: wishlists,
        total,
        page,
        limit,
      };
    } catch (error) {
      console.log('error creating UserBag item', error);
      throw new BadRequestException([error.message]);
    }
  }

  async findAll({
    userId,
    search,
    brand,
    category,
    status,
    page = 1,
    limit = 1000,
    role,
    all = true,
  }: {
    userId?: string;
    search?: string;
    brand?: string;
    category?: string;
    status?: OfferStatusEnum;
    page?: number;
    limit?: number;
    role?: RoleEnum;
    all?: boolean;
  }): Promise<ServiceResponseArray<UserBag>> {
    const skip = (page - 1) * limit;
    let query: any = {};
    if (role === RoleEnum.user) {
      status = OfferStatusEnum.ACTIVE;
    }
    // If search is provided, add a query to the search
    if (search && search.length > 0) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { brandName: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
          { userId: { $regex: userId, $options: 'i' } },
        ],
      };
    }

    query = {
      ...query,
      ...(userId && { userId }),
      ...(status && { offerStatus: status }),
      ...(brand && { brandName: brand }),
      ...(category && { categoryName: category }),
    };
    if (all && role === RoleEnum.admin) {
      delete query.userId;
    }
    const [userBags, total] = await Promise.all([
      this.userBagModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userBagModel.countDocuments(query),
    ]);

    return {
      data: userBags,
      total,
      page,
      limit,
    };
  }

  async findOne(query: {
    id: string;
    userId: string;
  }): Promise<ServiceResponseObject<UserBag>> {
    const { id, userId } = query;
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Wishlist not found']);
    }

    const wishlist = await this.userBagModel.findOne({
      offerId: id,
      userId,
    });

    if (!wishlist) {
      throw new NotFoundException(['Wishlist not found']);
    }

    return { data: wishlist };
  }

  async delete(query: {
    id: string;
    userId: string;
  }): Promise<ServiceResponseArray<UserBag>> {
    const { id, userId } = query;
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Wishlist not found']);
    }

    const wishlist = await this.userBagModel.deleteOne({
      offerId: id,
      userId,
    });

    if (!wishlist || wishlist.deletedCount === 0) {
      throw new NotFoundException(['Offer not found in UserBag']);
    }

    const skip = (page - 1) * limit;

    const [wishlists, total] = await Promise.all([
      this.userBagModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userBagModel.countDocuments({ userId }),
    ]);
    return {
      data: wishlists,
      total,
      page,
      limit,
    };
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
  }): Promise<ServiceResponseArray<UserBag>> {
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
      this.userBagModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userBagModel.countDocuments(query),
    ]);

    return {
      data: wishlists,
      total,
      page,
      limit,
    };
  }
}
