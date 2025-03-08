import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import { OffersController } from './offers.controller';
import { Offer } from './offer.schema';
import { OfferSchema } from './offer.schema';
import { OffersService } from './offers.service';
import { BrandsV2Module } from '../brands/brands.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Offer.name, schema: OfferSchema }]),
    BrandsV2Module,
  ],
  controllers: [OffersController],
  providers: [OffersService],
})
export class OffersV2Module {}
