import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ServiceResponseArray } from '../../utils/json-api-response.interceptor';
import { RoleEnum } from '../../roles/roles.enum';
import { UserBag } from './user-bag.schema';
import { OffersService } from '../offers/offers.service';
import { Offer } from '../offers/offer.schema';
import { CreateUserBagsDto, UserBagDto } from './user-bag.dto';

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
    userBagsDto: CreateUserBagsDto,
    userId: string,
  ): Promise<ServiceResponseArray<Offer>> {
    // Check if an offer with the same name (case-insensitive) exists
    const existingOffers = await this.offersService.findAllByIds({
      ids: [userBagsDto.offerId],
    });

    if (existingOffers) {
      // TODO check the once that are exist to be removed
      for (let i = 0; i < existingOffers.data.length; i++) {
        const offer: Offer = existingOffers.data[i].toJSON();

        const userBag = await this.userBagModel.findOne({
          offerId: offer.id,
          userId,
        });

        if (userBag) {
          continue;
        }

        // Create and save the new userBag
        const newWishlist = new this.userBagModel({
          ...offer,
          selectedSizes: userBagsDto.selectedSizes,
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

      const [userBags] = await Promise.all([
        this.userBagModel
          .find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .exec(),
        this.userBagModel.countDocuments({ userId }),
      ]);

      const userBagMap = new Map<string, UserBagDto>();
      userBags.forEach((userBag) => {
        userBagMap.set(userBag.offerId.toString(), {
          bagId: userBag.id,
          selectedSizes: userBag.toJSON().selectedSizes,
        });
      });

      const userBagIds = userBags.map((userBag) => userBag.offerId);
      const offers = await this.offersService.findAllByIds({ ids: userBagIds });

      const mappedOffers: any = offers.data.map((offer) => ({
        ...offer.toJSON(),
        selectedSizes: userBagMap.get(offer.id)?.selectedSizes,
        bagId: userBagMap.get(offer.id)?.bagId,
      }));
      return {
        data: mappedOffers,
        total: offers.total,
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
    const [userBags] = await Promise.all([
      this.userBagModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userBagModel.countDocuments(query),
    ]);
    const userBagMap = new Map<string, UserBagDto>();
    userBags.forEach((userBag) => {
      userBagMap.set(userBag.offerId.toString(), {
        bagId: userBag.id,
        selectedSizes: userBag.toJSON().selectedSizes,
      });
    });

    const userBagIds = userBags.map((userBag) => userBag.offerId);
    const offers = await this.offersService.findAllByIds({ ids: userBagIds });

    const mappedOffers: any = offers.data.map((offer) => ({
      ...offer.toJSON(),
      selectedSizes: userBagMap.get(offer.id)?.selectedSizes,
      bagId: userBagMap.get(offer.id)?.bagId,
    }));
    return {
      data: mappedOffers,
      total: offers.total,
      page,
      limit,
    };
  }

  async update(
    bagId: string,
    userBagsDto: CreateUserBagsDto,
    userId: string,
  ): Promise<ServiceResponseArray<Offer>> {
    if (!userBagsDto.offerId || !Types.ObjectId.isValid(userBagsDto.offerId)) {
      throw new NotFoundException(['Offer not found']);
    }

    const userBags = await this.userBagModel.findOneAndUpdate(
      {
        _id: bagId,
        offerId: userBagsDto.offerId,
        userId,
      },
      {
        selectedSizes: userBagsDto.selectedSizes,
      },
    );

    if (!userBags) {
      throw new NotFoundException(['This Bag was not found']);
    }

    return this.findAll({ userId });
  }

  async delete(query: {
    id: string;
    userId: string;
  }): Promise<ServiceResponseArray<Offer>> {
    const { id, userId } = query;
    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Bag not found']);
    }

    const userBag = await this.userBagModel.deleteOne({
      _id: id,
      userId,
    });

    if (!userBag || userBag.deletedCount === 0) {
      throw new NotFoundException(['Offer not found in UserBag']);
    }

    const skip = (page - 1) * limit;

    const [userBags] = await Promise.all([
      this.userBagModel
        .find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.userBagModel.countDocuments({ userId }),
    ]);

    const userBagMap = new Map<string, UserBagDto>();
    userBags.forEach((userBag) => {
      userBagMap.set(userBag.offerId.toString(), {
        bagId: userBag.id,
        selectedSizes: userBag.toJSON().selectedSizes,
      });
    });

    const userBagIds = userBags.map((userBag) => userBag.offerId);
    const offers = await this.offersService.findAllByIds({ ids: userBagIds });

    const mappedOffers: any = offers.data.map((offer) => ({
      ...offer.toJSON(),
      selectedSizes: userBagMap.get(offer.id)?.selectedSizes,
      bagId: userBagMap.get(offer.id)?.bagId,
    }));
    return {
      data: mappedOffers,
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
}
