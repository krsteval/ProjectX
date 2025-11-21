import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Product } from '../products/product.schema';
import { IsBoolean, IsDate, IsString } from 'class-validator';
import { OfferStatusEnum } from '../offers/types';
import { Types } from 'mongoose';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret.offerId;
      ret.wishlistId = ret._id.toString();

      // when using populate in group-purchases we might not select the availableSizes field
      if (ret.availableSizes) {
        ret.availableSizesArray = Object.keys(ret.availableSizes).map(
          (size) => ({
            size,
            quantity: ret.availableSizes[size],
          }),
        );
      }
      delete ret._id;
      return ret;
    },
  },
})
export class Wishlist extends Product {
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
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;
  // Here we will populate user data from userId
  user: any;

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
    required: false,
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
  selectedSizes: Record<string, number>;
}

export const WishlistSchema = SchemaFactory.createForClass(Wishlist);

// Indexes coming from the Product schema
// ProductSchema.index({ name: 1 });
// ProductSchema.index({ categoryName: 1 });
// ProductSchema.index({ brandName: 1 });

// categoryId and brandId are used get the active filters
WishlistSchema.index({ categoryId: 1 });
WishlistSchema.index({ brandId: 1 });

// status, startsAt and expiresAt are used to get the active offers
WishlistSchema.index({ status: 1 });
WishlistSchema.index({ startsAt: 1 });
WishlistSchema.index({ expiresAt: 1 });

// Define virtual for offer population
WishlistSchema.virtual('user', {
  ref: 'UserSchemaClass',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});
