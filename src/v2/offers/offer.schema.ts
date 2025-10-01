import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Product } from '../products/product.schema';
import { OfferStatusEnum } from './types';
import { IsDate, IsString } from 'class-validator';
import { User } from '../../users/domain/user';
import { toZonedTime } from 'date-fns-tz';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret._id.toString();

      // Convert stored UTC Dates to ET for API responses
      if (ret.startsAt) {
        ret.startsAtUTC = ret.startsAt.toISOString();
        ret.startsAtETC = toZonedTime(ret.startsAt, 'America/New_York');
      }
      if (ret.expiresAt) {
        ret.expiresAtUTC = ret.expiresAt.toISOString();
        ret.expiresAtETC = toZonedTime(ret.expiresAt, 'America/New_York');
      }

      // when using populate in group-purchases we might not select the availableSizes field
      if (ret.availableSizes) {
        ret.availableSizesArray = Object.keys(ret.availableSizes).map(
          (size) => ({
            size,
            quantity: ret.availableSizes[size],
          }),
        );
      }
      if (ret.availableSizes) {
        ret.offersLeftToConfirmDeal = Object.values(
          ret.availableSizes as Record<string, number>,
        ).reduce((total, num) => total + num, 0);
      }
      ret.discountPercentage = 0;
      if (
        typeof ret.retailPrice === 'number' &&
        typeof ret.price === 'number' &&
        ret.price > 0 &&
        ret.retailPrice > ret.price
      ) {
        ret.discountPercentage =
          Math.round(
            ((ret.retailPrice - ret.price) / ret.retailPrice) * 100 * 100,
          ) / 100; // rounded to 2 decimals
      }
      delete ret._id;
      return ret;
    },
  },
})
export class Offer extends Product {
  @Prop({
    required: true,
  })
  @IsDate()
  expiresAt: Date;

  @Prop({
    required: true,
  })
  @IsDate()
  startsAt: Date;

  @Prop({ required: true, enum: OfferStatusEnum })
  status: OfferStatusEnum;
  @Prop({
    required: true,
    type: Object,
    validate: {
      validator: function (obj: Record<string, any>) {
        return Object.entries(obj).every(
          ([key, value]) =>
            typeof key === 'string' && typeof value === 'number',
        );
      },
      message: 'available sizes must have string keys and number values',
    },
  })
  availableSizes: Record<string, number>;

  @Prop({ required: false })
  @IsString()
  referenceNumber: string;

  @Prop({ required: false })
  @IsString()
  compositionCare: string;

  @Prop({ required: false })
  @IsString()
  deliveryReturns: string;

  @Prop({ required: false })
  @IsString()
  productId: string;

  discountPercentage: number;

  similarOffers?: Offer[];
  buyBy?: User[];
  selectedSizes?: Record<string, number> | null;
  offersLeftToConfirmDeal?: number;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);

// Indexes coming from the Product schema
// ProductSchema.index({ name: 1 });
// ProductSchema.index({ categoryName: 1 });
// ProductSchema.index({ brandName: 1 });

// categoryId and brandId are used get the active filters
OfferSchema.index({ categoryId: 1 });
OfferSchema.index({ brandId: 1 });

// status, startsAt and expiresAt are used to get the active offers
OfferSchema.index({ status: 1 });
OfferSchema.index({ startsAt: 1 });
OfferSchema.index({ expiresAt: 1 });

OfferSchema.virtual('similarOffers');
OfferSchema.virtual('buyBy');
OfferSchema.virtual('selectedSizes');
OfferSchema.virtual('offersLeftToConfirmDeal');
OfferSchema.virtual('discountPercentage');
