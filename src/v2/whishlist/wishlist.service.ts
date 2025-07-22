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
import { OffersService } from '../offers/offers.service';
import { Offer } from '../offers/offer.schema';

const page = 1;
const limit = 1000;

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
  ): Promise<ServiceResponseArray<Offer>> {
    // Check if an offer with the same name (case-insensitive) exists
    const existingOffer = await this.offersService.findAllByIds({
      ids: wishlistDto.offerIds,
    });

    if (existingOffer) {
      // TODO check the once that are exist to be removed
      for (let i = 0; i < existingOffer.data.length; i++) {
        const offer: Offer = existingOffer.data[i].toJSON();

        const wishlist = await this.wishlistModel.findOne({
          offerId: offer.id,
          userId,
        });

        if (wishlist) {
          continue;
        }

        // Create and save the new wishlist
        const newWishlist = new this.wishlistModel({
          ...offer,
          offerId: offer.id,
          userId,
          temporaryReserved: Object.values(offer.availableSizes).includes(0), // check if we have available size
          availableSizes: offer.availableSizes,
        });

        await newWishlist.save();
      }
    } else {
      throw new NotFoundException(['Wishlist not found']);
    }

    try {
      const skip = (page - 1) * limit;

      const [wishlists, total] = await Promise.all([
        this.wishlistModel
          .find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        this.wishlistModel.countDocuments({ userId }),
      ]);

      const userBagIds = wishlists.map((userBag) => userBag.offerId);
      const offers = await this.offersService.findAllByIds({ ids: userBagIds });
      return {
        data: offers.data,
        total: offers.total,
        page,
        limit,
      };
    } catch (error) {
      console.log('error creating wishlist item', error);
      throw new BadRequestException([error.message]);
    }
  }

  async findAll({
    userId,
    search,
    brand,
    category,
    page = 1,
    limit = 1000,
    role,
    all = true,
  }: {
    userId?: string;
    search?: string;
    brand?: string;
    category?: string;
    page?: number;
    limit?: number;
    role?: RoleEnum;
    all?: boolean;
  }): Promise<ServiceResponseArray<Offer>> {
    const skip = (page - 1) * limit;
    let query: any = {};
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
      ...(brand && { brandName: brand }),
      ...(category && { categoryName: category }),
    };
    if (all && role === RoleEnum.admin) {
      delete query.userId;
    }
    const [wishlists] = await Promise.all([
      this.wishlistModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.wishlistModel.countDocuments(query),
    ]);

    const userBagIds = wishlists.map((userBag) => userBag.offerId);
    const offers = await this.offersService.findAllByIds({ ids: userBagIds });

    return {
      data: offers.data,
      total: offers.total,
      page,
      limit,
    };
  }

  async findOne(query: {
    id: string;
    userId: string;
  }): Promise<ServiceResponseObject<Wishlist>> {
    const { id, userId } = query;
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Wishlist not found']);
    }

    const wishlist = await this.wishlistModel.findOne({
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
  }): Promise<ServiceResponseArray<Offer>> {
    const { id, userId } = query;
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Wishlist not found']);
    }

    const wishlist = await this.wishlistModel.deleteOne({
      offerId: id,
      userId,
    });

    if (!wishlist || wishlist.deletedCount === 0) {
      throw new NotFoundException(['Offer not found']);
    }

    const skip = (page - 1) * limit;

    const [wishlists] = await Promise.all([
      this.wishlistModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.wishlistModel.countDocuments({ userId }),
    ]);
    const userBagIds = wishlists.map((userBag) => userBag.offerId);
    const offers = await this.offersService.findAllByIds({ ids: userBagIds });
    return {
      data: offers.data,
      total: offers.total,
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
  }): Promise<ServiceResponseArray<Offer>> {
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

    const [wishlists] = await Promise.all([
      this.wishlistModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.wishlistModel.countDocuments(query),
    ]);

    const userBagIds = wishlists.map((userBag) => userBag.offerId);
    const offers = await this.offersService.findAllByIds({ ids: userBagIds });
    return {
      data: offers.data,
      total: offers.total,
      page,
      limit,
    };
  }
}
