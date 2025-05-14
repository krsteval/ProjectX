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
} from './group-purchases.dto';
import { RoleEnum } from '../../roles/roles.enum';

@Injectable()
export class GroupPurchasesService {
  constructor(
    @InjectModel(GroupPurchase.name)
    private groupPurchaseModel: Model<GroupPurchase>,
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

  // ADMIN ONLY
  async findAll({
    userId,
    offerId,
    page = 1,
    limit = 25,
  }: FindAllGroupPurchasesDto) {
    const skip = (page - 1) * limit;
    const query = {
      ...(userId && { userId }),
      ...(offerId && { offerId }),
    };

    const [groupPurchases, total] = await Promise.all([
      this.groupPurchaseModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('offer', 'status name price retailPrice')
        .exec(),
      this.groupPurchaseModel.countDocuments(query),
    ]);

    return { data: groupPurchases, total, page, limit };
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
    twoWeeksAgo.setDate(now.getDate() - 14);

    const groupPurchases = await this.groupPurchaseModel
      .find({
        // status: OfferStatusEnum.COMPLETED,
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

    return { data: groupPurchases };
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
    status,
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
      { $match: status ? { 'offer.status': status } : {} }, // Only filter by status if provided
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
