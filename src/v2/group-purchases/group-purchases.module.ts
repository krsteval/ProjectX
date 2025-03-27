import { GroupPurchaseSchema } from './group-purchase.schema';

import { GroupPurchase } from './group-purchase.schema';

import { MongooseModule } from '@nestjs/mongoose';
import { GroupPurchasesService } from './group-purchases.service';
import { Module, forwardRef } from '@nestjs/common';
import { GroupPurchasesFactory } from './group-purchases.factory';
import { GroupPurchasesController } from './group-purchases.controller';
import { OffersV2Module } from '../offers/offers.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: GroupPurchase.name, schema: GroupPurchaseSchema },
    ]),
    forwardRef(() => OffersV2Module),
  ],
  controllers: [GroupPurchasesController],
  providers: [GroupPurchasesService, GroupPurchasesFactory],
  exports: [GroupPurchasesService],
})
export class GroupPurchasesModuleV2 {}
