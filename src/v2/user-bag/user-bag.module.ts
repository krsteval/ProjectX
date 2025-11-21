import { MongooseModule } from '@nestjs/mongoose';
import { forwardRef, Module } from '@nestjs/common';
import { UserBagController } from './user-bag.controller';
import { UserBag, UserBagSchema } from './user-bag.schema';
import { UserBagService } from './user-bag.service';
import { OffersV2Module } from '../offers/offers.module';
import { BrandsV2Module } from '../brands/brands.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: UserBag.name, schema: UserBagSchema }]),
    forwardRef(() => OffersV2Module),
    BrandsV2Module,
  ],
  controllers: [UserBagController],
  providers: [UserBagService],
  exports: [UserBagService],
})
export class UserBagModule {}
