import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Channel } from './channels.schema';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';

@Injectable()
export class ChannelsService {
  constructor(
    @InjectModel(Channel.name)
    private channelModel: Model<Channel>,
  ) {}

  async findAll({
    search,
    page = 1,
    limit = 1000,
    all = false,
  }: {
    search?: string;
    page?: number;
    limit?: number;
    all?: boolean;
  }): Promise<ServiceResponseArray<Channel>> {
    const skip = (page - 1) * limit;
    let query = {};

    if (search && search.length > 0) {
      query = { channelId: { $regex: search, $options: 'i' } };
    }
    if (!all) {
      query = { ...query, isActive: true };
    }

    const [channels, total] = await Promise.all([
      this.channelModel
        .find(query)
        .sort({ channelId: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.channelModel.countDocuments(query),
    ]);

    return {
      data: channels,
      total,
      page,
      limit,
    };
  }

  async findAllHome({
    page = 1,
    limit = 10,
  }: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<Channel[]> {
    const skip = (page - 1) * limit;
    const query = {};
    const channels = await this.channelModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    return channels.map((channel) => ({
      ...channel,
      _id: channel._id.toString(),
      id: channel._id.toString(),
    }));
  }

  async findById(
    id: Types.ObjectId | string,
  ): Promise<ServiceResponseObject<Channel>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['Channel not found']);
    }

    const channel = await this.channelModel.findById(id).exec();

    if (!channel) {
      throw new NotFoundException(['Channel not found']);
    }
    return {
      data: channel,
    };
  }

  async findAllByIds(ids: string[]): Promise<ServiceResponseArray<Channel>> {
    const channels = await this.channelModel
      .find({
        _id: { $in: ids },
      })
      .exec();

    return {
      data: channels,
      total: channels.length,
      page: 1,
      limit: channels.length,
    };
  }

  async updateById(
    id: Types.ObjectId | string,
    data: Partial<Channel>,
  ): Promise<ServiceResponseObject<Channel>> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Channel not found');
    }

    const channel = await this.channelModel
      .findByIdAndUpdate(id, data, { new: true })
      .exec();

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }
    return {
      data: channel,
    };
  }

  async create(
    data: Partial<Channel>,
  ): Promise<ServiceResponseObject<Channel>> {
    const existingBrand = await this.channelModel.findOne({
      name: { $regex: `^${data.channelId}$`, $options: 'i' },
    });

    if (existingBrand) {
      throw new ConflictException(['channel already exists']);
    }

    const channel = new this.channelModel(data);
    return { data: await channel.save() };
  }

  async deleteById(id: Types.ObjectId): Promise<void> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['channel not found']);
    }

    await this.channelModel.deleteOne({ _id: id }).exec();
  }
}
