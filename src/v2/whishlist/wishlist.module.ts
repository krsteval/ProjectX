import { MongooseModule } from '@nestjs/mongoose';
import { forwardRef, Module } from '@nestjs/common';
import { WishlistController } from './wishlist.controller';
import { Wishlist, WishlistSchema } from './wishlist.schema';
import { WishlistService } from './wishlist.service';
import { OffersV2Module } from '../offers/offers.module';
import { BrandsV2Module } from '../brands/brands.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Wishlist.name, schema: WishlistSchema },
    ]),
    forwardRef(() => OffersV2Module),
    BrandsV2Module,
  ],
  controllers: [WishlistController],
  providers: [WishlistService],
  exports: [WishlistService],
})
export class WishlistV2Module {}
