import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Offer } from './offer.schema';

// Test Factory
@Injectable()
export class OffersFactory {
  constructor(@InjectModel(Offer.name) private offerModel: Model<Offer>) {}

  // USED FOR TESTING PURPOSES ONLY
  async create(offerData: any): Promise<Offer> {
    return this.offerModel.create(offerData);
  }

  // USED FOR TESTING PURPOSES ONLY
  async deleteById(id: Types.ObjectId): Promise<void> {
    await this.offerModel.findByIdAndDelete(id);
  }
}
