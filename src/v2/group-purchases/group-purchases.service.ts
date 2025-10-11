import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GroupPurchase } from './group-purchase.schema';
import { InjectModel } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import {
  CreateGroupPurchaseDto,
  FindAllGroupPurchasesByUserIdDto,
  FindAllGroupPurchasesDto,
  FindAllGroupPurchasesForOfferDto,
  UpdateGroupPurchaseOfferDto,
} from './group-purchases.dto';
import { RoleEnum } from '../../roles/roles.enum';
import { Offer } from '../offers/offer.schema';
import {
  deliveryMethods,
  DeliveryMethodStatusEnum,
  OfferStatusEnum,
} from '../offers/types';

@Injectable()
export class GroupPurchasesService {
  constructor(
    @InjectModel(GroupPurchase.name)
    private groupPurchaseModel: Model<GroupPurchase>,
    @InjectModel(Offer.name) private offerModel: Model<Offer>,
  ) {}

  async create(
    data: CreateGroupPurchaseDto,
    options?: { session?: mongoose.ClientSession },
  ) {
    try {
      const groupPurchase = new this.groupPurchaseModel(data);
      await groupPurchase.save({
        ...options,
      });
      return { data: groupPurchase };
    } catch (error) {
      console.log('Error in create group purchase', error);
      throw new BadRequestException(error);
    }
  }

  async update(id, data: UpdateGroupPurchaseOfferDto) {
    try {
      const groupPurchase = await this.groupPurchaseModel
        .findByIdAndUpdate(id, data, { new: true })
        .exec();

      if (!groupPurchase) {
        throw new NotFoundException('Purchase not found');
      }
      return { data: groupPurchase };
    } catch (error) {
      console.log('Error in update group purchase', error);
      throw new BadRequestException(error);
    }
  }

  async updateStatus(offerId, data: UpdateGroupPurchaseOfferDto) {
    try {
      const groupPurchase = await this.groupPurchaseModel
        .updateMany({ offerId }, data)
        .exec();

      if (!groupPurchase) {
        throw new NotFoundException('Purchase not found');
      }
      return { data: groupPurchase };
    } catch (error) {
      console.log('Error in update group purchase', error);
      throw new BadRequestException(error);
    }
  }

  // ADMIN ONLY
  async findAll({
    userId,
    offerId,
    page = 1,
    limit = 25,
    search,
    status,
  }: FindAllGroupPurchasesDto) {
    const skip = (page - 1) * limit;
    let offerIds: string[] | undefined;

    // 1. If searching, find relevant offer IDs
    if (search && search.length > 0) {
      const offers = await this.offerModel
        .find(
          {
            name: { $regex: search, $options: 'i' },
            status: OfferStatusEnum.ACTIVE,
          },
          '_id',
        )
        .lean();
      offerIds = offers.map((o) => o._id.toString());
    }
    // 2. Build your groupPurchase query
    const query: any = {
      ...(userId && { userId }),
      ...(offerId && { offerId }),
    };
    if (status) {
      query.purchaseStatus = { $in: status };
    }
    // 3. If searching offers, add offerId condition
    if (offerIds) {
      // Prevent querying with empty array (would yield no results)
      if (offerIds.length === 0) return { data: [], total: 0, page, limit };
      query.offerId = { $in: offerIds };
    }

    // 4. Fetch/paginate groupPurchases
    const [groupPurchases, total] = await Promise.all([
      this.groupPurchaseModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate(
          'offer',
          'status name price retailPrice images description shortDescription availableSizes offersLeftToConfirmDeal expiresAt',
        )
        .populate('user', 'firstName lastName')
        .exec(),
      this.groupPurchaseModel.countDocuments(query),
    ]);

    const transformedGroupPurchases: any = groupPurchases.map(
      (groupPurchase) => {
        const method = deliveryMethods.find(
          (x) => x.type === groupPurchase.deliveryMethod,
        );
        const toJSON = groupPurchase.toJSON
          ? groupPurchase.toJSON()
          : groupPurchase;
        if (method && method.price) {
          return {
            ...toJSON,
            shippingPrice: method.price,
            price: toJSON.price + method.price,
            originalPrice: toJSON.price,
          };
        } else {
          // fallback/default values
          return {
            ...toJSON,
            shippingPrice: 25,
            deliveryMethod: DeliveryMethodStatusEnum.STANDARD,
            originalPrice: toJSON.price,
          };
        }
      },
    );

    return { data: transformedGroupPurchases, total, page, limit };
  }

  async findAllUserOffer({ offerIds }: FindAllGroupPurchasesForOfferDto) {
    const query = {
      offerId: {
        $in: offerIds,
      },
    };

    const groupPurchases = await this.groupPurchaseModel
      .find(query)
      .populate('user', 'firstName lastName photo')
      .lean()
      .exec();
    return { data: groupPurchases };
  }

  async findAllHome({ page = 1, limit = 5 }: FindAllGroupPurchasesDto) {
    const skip = (page - 1) * limit;
    const now = new Date();
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(now.getDate() - 30);

    const groupPurchases = await this.groupPurchaseModel
      .find({
        createdAt: { $gte: twoWeeksAgo, $lte: now },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate(
        'offer',
        'status name price retailPrice expiresAt brandName images',
      )
      .lean()
      .exec();

    return {
      data: groupPurchases.filter(
        (x) => x.offer && x.offer.status === OfferStatusEnum.ACTIVE,
      ),
    };
  }

  async findOne({
    id,
    role,
    userId,
  }: {
    id: string;
    role: RoleEnum;
    userId?: string;
  }) {
    try {
      if (role === RoleEnum.admin) {
        return this.__findById(id);
      }

      if (role === RoleEnum.user) {
        return this.__findByIdAndUserId(id, userId as string);
      }
    } catch (error) {
      console.log('Error in findOne group purchase', error);
      throw new BadRequestException(error);
    }
  }

  async findAllByUserId({
    userId,
    page = 1,
    limit = 25,
  }: FindAllGroupPurchasesByUserIdDto) {
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestException(['invalid user id']);
    }

    const query = { userId };
    const skip = (page - 1) * limit;

    const finishedGroupPurchases = await this.groupPurchaseModel.aggregate([
      { $match: query },
      {
        $lookup: {
          from: 'offers',
          localField: 'offerId',
          foreignField: '_id',
          as: 'offer',
        },
      },
      { $unwind: '$offer' }, // Convert the offer array to a single object
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          paginatedGroupPurchases: [
            { $skip: skip }, // Skip for pagination
            { $limit: limit }, // Limit results
          ],
          totalCount: [{ $count: 'total' }], // Count unique brands
        },
      },
    ]);

    const groupPurchases = finishedGroupPurchases[0].paginatedGroupPurchases;
    const total = finishedGroupPurchases[0].totalCount[0]?.total || 0;

    return {
      data: groupPurchases,
      total,
      page,
      limit,
    };
  }

  private async __findById(id: string) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['group purchase not found']);
    }

    const groupPurchase = await this.groupPurchaseModel
      .findById(id)
      .populate('offer', 'status name price retailPrice')
      .exec();

    if (!groupPurchase) {
      throw new NotFoundException(['group purchase not found']);
    }

    return { data: groupPurchase };
  }

  private async __findByIdAndUserId(id: string, userId: string) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['group purchase not found']);
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestException(['invalid user id']);
    }

    const groupPurchase = await this.groupPurchaseModel
      .findOne({
        _id: id,
        userId,
      })
      .populate('offer', 'status name price retailPrice')
      .exec();

    if (!groupPurchase) {
      throw new NotFoundException(['group purchase not found']);
    }

    return { data: groupPurchase };
  }
}
