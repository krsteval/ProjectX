import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import { OffersController } from './offers.controller';
import { Offer } from './offer.schema';
import { OfferSchema } from './offer.schema';
import { OffersService } from './offers.service';
import { BrandsV2Module } from '../brands/brands.module';
import { FiltersController } from './filters.controller';
import { OffersFactory } from './offers.factory';
import { PurchasesController } from './purchases.controller';
import { GroupPurchasesModuleV2 } from '../group-purchases/group-purchases.module';
import { WishlistV2Module } from '../whishlist/wishlist.module';
@Module({
  imports: [
    MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }]),
    BrandsV2Module,
    GroupPurchasesModuleV2,
    WishlistV2Module,
  ],
  controllers: [OffersController, FiltersController, PurchasesController],
  providers: [OffersService, OffersFactory],
  exports: [OffersService],
})
export class OffersV2Module {}
