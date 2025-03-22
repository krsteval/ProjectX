import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import { OffersController } from './offers.controller';
import { Offer } from './offer.schema';
import { OfferSchema } from './offer.schema';
import { OffersService } from './offers.service';
import { BrandsV2Module } from '../brands/brands.module';
import { FiltersController } from './filters.controller';
import { OffersFactory } from './offers.factory';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }]),
    BrandsV2Module,
  ],
  controllers: [OffersController, FiltersController],
  providers: [OffersService, OffersFactory],
})
export class OffersV2Module {}
