import { GroupPurchaseSchema } from './group-purchase.schema';

import { GroupPurchase } from './group-purchase.schema';

import { MongooseModule } from '@nestjs/mongoose';
import { GroupPurchasesService } from './group-purchases.service';
import { Module } from '@nestjs/common';
import { GroupPurchasesFactory } from './group-purchases.factory';
import { GroupPurchasesController } from './group-purchases.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GroupPurchase.name, schema: GroupPurchaseSchema },
    ]),
  ],
  controllers: [GroupPurchasesController],
  providers: [GroupPurchasesService, GroupPurchasesFactory],
  exports: [GroupPurchasesService],
})
export class GroupPurchasesModuleV2 {}
