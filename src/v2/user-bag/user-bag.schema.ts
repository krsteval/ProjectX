import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Product } from '../products/product.schema';
import { IsBoolean, IsDate, IsString } from 'class-validator';
import { OfferStatusEnum } from '../offers/types';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret.offerId;
      ret.userBagItemId = ret._id.toString();

      // when using populate in group-purchases we might not select the availableSizes field
      if (ret.availableSizes) {
        ret.availableSizesArray = Object.keys(ret.availableSizes).map(
          (size) => ({
            size,
            quantity: ret.availableSizes[size],
          }),
        );
      }
      if (ret.selectedSizes) {
        ret.selectedSizes = Object.keys(ret.availableSizes)
          .filter((size) => ret.selectedSizes[size]) // keep only sizes that exist (not falsy: not undefined, 0, null, etc)
          .map((size) => ({
            size,
            quantity: ret.selectedSizes[size],
          }));
      }
      delete ret._id;
      return ret;
    },
  },
})
export class UserBag extends Product {
  @Prop({
    required: true,
  })
  @IsDate()
  expiresAt: Date;

  @Prop({
    required: true,
  })
  @IsString()
  offerId: string;

  @Prop({ required: false, enum: OfferStatusEnum })
  offerStatus: OfferStatusEnum;

  @Prop({
    required: true,
  })
  @IsString()
  userId: string;

  @Prop({
    required: true,
  })
  @IsDate()
  startsAt: Date;

  @Prop({
    required: false,
  })
  @IsBoolean()
  temporaryReserved: boolean;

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
      message: 'selected sizes must have string keys and number values',
    },
  })
  selectedSizes: Record<string, number>;
}

export const UserBagSchema = SchemaFactory.createForClass(UserBag);

// Indexes coming from the Product schema
// ProductSchema.index({ name: 1 });
// ProductSchema.index({ categoryName: 1 });
// ProductSchema.index({ brandName: 1 });

// categoryId and brandId are used get the active filters
UserBagSchema.index({ categoryId: 1 });
UserBagSchema.index({ brandId: 1 });

// status, startsAt and expiresAt are used to get the active offers
UserBagSchema.index({ status: 1 });
UserBagSchema.index({ startsAt: 1 });
UserBagSchema.index({ expiresAt: 1 });
