import { InjectModel } from '@nestjs/mongoose';
import { GroupPurchase } from './group-purchase.schema';
import { Model, Types } from 'mongoose';

// Test Factory
export class GroupPurchasesFactory {
  constructor(
    @InjectModel(GroupPurchase.name)
    private groupPurchaseModel: Model<GroupPurchase>,
  ) {}

  // USED FOR TESTING PURPOSES
  // USED FOR TESTING PURPOSES
  // USED FOR TESTING PURPOSES
  // USED FOR TESTING PURPOSES
  // USED FOR TESTING PURPOSES
  async deleteById(id: Types.ObjectId | string) {
    await this.groupPurchaseModel.findByIdAndDelete(id);
  }
}
