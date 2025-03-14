import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
import {
  ACTIVE_OFFER_QUERY,
  ACTIVE_TO_EXPIRED_OFFER_QUERY,
  UPCOMING_TO_ACTIVE_OFFER_QUERY,
} from './constants';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RoleEnum } from '../../roles/roles.enum';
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
    let status = OfferStatusEnum.UPCOMING;
    try {
      // Will throw an error if the brand is not found
      brand = await this.brandService.findById(brandId);
    } catch (error) {
      throw new BadRequestException('Invalid brand');
    }

    const existingOffer = await this.offerModel.findOne({
      name: { $regex: `^${offerData.name}$`, $options: 'i' },
    });

    // If the offer already exists and it's status is ACTIVE or UPCOMING, throw an error
    if (
      existingOffer &&
      (existingOffer.status === OfferStatusEnum.ACTIVE ||
        existingOffer.status === OfferStatusEnum.UPCOMING)
    ) {
      throw new ConflictException('Offer is already active');
    }

    // If the startAt date is in the past and the expiresAt date is in the future, set the status to active
    if (
      new Date(offerData.startsAt) < new Date() &&
      new Date(offerData.expiresAt) > new Date()
    ) {
      status = OfferStatusEnum.ACTIVE;
    }

    const newOffer = new this.offerModel({
      ...offerData,
      status,
      brandName: brand.data.name,
      categoryName: CATEGORIES[categoryId].name,
    });

    return { data: await newOffer.save() };
  }

  async update(id: string, updates: UpdateOfferDto) {
    const offer = await this.offerModel.findByIdAndUpdate(id, updates, {
      new: true,
    });
    return { data: offer };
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
  }): Promise<ServiceResponseArray<Product>> {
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

    const [offers, total] = await Promise.all([
      this.offerModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.offerModel.countDocuments(query),
    ]);

    return {
      data: offers,
      total,
      page,
      limit,
    };
  }

  async findOne(query: {
    id: string;
    role: RoleEnum;
  }): Promise<ServiceResponseObject<Offer>> {
    const { id, role } = query;

    // If the role is user, only return active offer
    const status = role === RoleEnum.user ? OfferStatusEnum.ACTIVE : undefined;

    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Offer not found');
    }

    const offer = await this.offerModel.findOne({
      _id: id,
      ...(status && { status }),
    });

    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    return { data: offer };
  }

  async findAllBrandsWithActiveOffers({
    category,
    page = 1,
    limit = 25,
  }: {
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<string>> {
    const skip = (page - 1) * limit;
    // Filter active offers by category if provided
    const query = {
      ...(category && { categoryName: category }),
      ...ACTIVE_OFFER_QUERY,
    };
    const result = await this.offerModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            id: '$brandId',
            name: '$brandName',
          },
        },
      }, // Get unique brand id/name pairs
      { $sort: { '_id.name': -1 } }, // Sort by brand name descending
      {
        $facet: {
          paginatedBrands: [
            { $skip: skip }, // Skip for pagination
            { $limit: limit }, // Limit results
          ],
          totalCount: [{ $count: 'total' }], // Count unique brands
        },
      },
    ]);

    // Extract results
    const brands = result[0].paginatedBrands.map((b) => b._id);
    const total = result[0].totalCount[0]?.total || 0;

    return {
      data: brands,
      total,
      page,
      limit,
    };
  }

  async findAllCategoriesWithActiveOffers({
    brand,
    page = 1,
    limit = 25,
  }: {
    brand?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<string>> {
    const skip = (page - 1) * limit;

    // Filter active offers by brand if provided
    const query = {
      ...(brand && { brandName: brand }),
      ...ACTIVE_OFFER_QUERY,
    };

    const result = await this.offerModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            id: '$categoryId',
            name: '$categoryName',
          },
        },
      }, // Get unique category names
      { $sort: { '_id.name': -1 } }, // Sort category names in descending order
      {
        $facet: {
          paginatedCategories: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'total' }],
        },
      },
    ]);

    const categories = result[0].paginatedCategories.map((c) => c._id);
    const total = result[0].totalCount[0]?.total || 0;

    return {
      data: categories,
      total,
      page,
      limit,
    };
  }

  @Cron(CronExpression.EVERY_2_HOURS)
  async handleOfferStatusCron() {
    console.log('handleOfferStatusCron: Cron job started');

    try {
      // Update offers that were upcoming to active
      const result1 = await this.offerModel
        .find(UPCOMING_TO_ACTIVE_OFFER_QUERY)
        .updateMany({}, { $set: { status: OfferStatusEnum.ACTIVE } });

      console.log(
        'handleOfferStatusCron: UPCOMING_TO_ACTIVE_OFFER_QUERY',
        result1,
      );
    } catch (error) {
      console.error(
        'handleOfferStatusCron: UPCOMING_TO_ACTIVE_OFFER_QUERY: Error',
        error,
      );
    }

    try {
      // Update offers that were active to expired
      const result2 = await this.offerModel
        .find(ACTIVE_TO_EXPIRED_OFFER_QUERY)
        .updateMany({}, { $set: { status: OfferStatusEnum.EXPIRED } });

      console.log(
        'handleOfferStatusCron: ACTIVE_TO_EXPIRED_OFFER_QUERY',
        result2,
      );
    } catch (error) {
      console.error(
        'handleOfferStatusCron: ACTIVE_TO_EXPIRED_OFFER_QUERY: Error',
        error,
      );
    }

    console.log('handleOfferStatusCron: Cron job executed');
  }
}
