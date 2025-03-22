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
      this.groupPurchaseModel.find(query).skip(skip).limit(limit).exec(),
      this.groupPurchaseModel.countDocuments(query),
    ]);

    return { data: groupPurchases, total, page, limit };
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

  async __findById(id: string) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['group purchase not found']);
    }

    const groupPurchase = await this.groupPurchaseModel.findById(id);

    if (!groupPurchase) {
      throw new NotFoundException(['group purchase not found']);
    }

    return { data: groupPurchase };
  }

  async __findByIdAndUserId(id: string, userId: string) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['group purchase not found']);
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestException(['invalid user id']);
    }

    const groupPurchase = await this.groupPurchaseModel.findOne({
      _id: id,
      userId,
    });

    if (!groupPurchase) {
      throw new NotFoundException(['group purchase not found']);
    }

    return { data: groupPurchase };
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

  async findOneByIdAndUserId({ id, userId }: { id: string; userId: string }) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid group purchase id');
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user id');
    }

    const groupPurchase = await this.groupPurchaseModel.findOne({
      _id: id,
      userId: userId,
    });

    if (!groupPurchase) {
      throw new NotFoundException('Group purchase not found');
    }

    return groupPurchase;
  }
}
