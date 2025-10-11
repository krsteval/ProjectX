import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import {
  OfferPurchaseStatusEnum,
  OfferStatusEnum,
  PurchaseStatusEnum,
  ShippingCarrierStatusEnum,
  DeliveryMethodStatusEnum,
} from '../offers/types';
import { OfferSchema } from '../offers/offer.schema';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;

      ret.originalPrice = ret.price;
      // for each property in offer create a new property in ret appending 'offer' to the key and making it camelCase
      if (ret.offer) {
        Object.keys(ret.offer).forEach((key) => {
          ret[`offer${key.charAt(0).toUpperCase() + key.slice(1)}`] =
            ret.offer[key];
        });

        if (
          ret.offer.status === OfferStatusEnum.CANCELED ||
          ret.offer.status === OfferStatusEnum.EXPIRED
        ) {
          ret.purchaseStatus = PurchaseStatusEnum.CANCELED;
        }
        if (ret.offer.expiresAt) {
          const expiresDate = new Date(ret.offer.expiresAt);
          // Add 7 days (in ms)
          expiresDate.setDate(expiresDate.getDate() + 7);

          ret.deliveryDate = expiresDate;
        }
        ret.offer = undefined;
      }
      // for each property in user create a new property in ret appending 'user' to the key and making it camelCase
      if (ret.user) {
        Object.keys(ret.user).forEach((key) => {
          ret[`user${key.charAt(0).toUpperCase() + key.slice(1)}`] =
            ret.user[key];
        });
        // ret.user = undefined;
      }
      if (ret.createdAt) {
        ret.purchaseOn = ret.createdAt;
      }
      ret.completedAt = null;
      if (ret.status === PurchaseStatusEnum.CONFIRMED) {
        ret.completedAt = ret.updatedAt;
      }
      return ret;
    },
  },
})
export class GroupPurchase extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  userId: Types.ObjectId;
  // Here we will populate user data from userId
  user: any;

  @Prop({ type: Types.ObjectId, ref: 'Offer', required: true })
  offerId: Types.ObjectId;

  // Here we will populate offer data from offerId
  offer: any;

  @Prop({ required: true })
  size: string;

  @Prop({ required: true })
  price: number;

  @Prop({
    required: false,
    enum: PurchaseStatusEnum,
    default: PurchaseStatusEnum.PENDING,
  })
  purchaseStatus: PurchaseStatusEnum;

  @Prop({ required: true })
  shippingAddress: string;

  @Prop({ required: true })
  shippingCity: string;

  @Prop({ required: true })
  shippingState: string;

  @Prop({ required: true })
  shippingZip: string;

  @Prop({ required: true })
  shippingCountry: string;

  @Prop({ required: true })
  shippingPhone: string;

  @Prop({ required: true })
  billingName: string;

  @Prop({ required: true })
  billingAddress: string;

  @Prop({ required: true })
  billingCity: string;

  @Prop({ required: true })
  billingState: string;

  @Prop({ required: true })
  billingZip: string;

  @Prop({
    required: false,
    enum: OfferPurchaseStatusEnum,
    default: OfferPurchaseStatusEnum.UNFILLED,
  })
  offerPurchaseStatus?: OfferPurchaseStatusEnum;

  @Prop({
    required: false,
  })
  trackingNumber?: string;

  @Prop({
    required: false,
    enum: ShippingCarrierStatusEnum,
  })
  shippingCarrier?: ShippingCarrierStatusEnum;

  @Prop({
    required: false,
    enum: DeliveryMethodStatusEnum,
    default: DeliveryMethodStatusEnum.STANDARD,
  })
  deliveryMethod?: DeliveryMethodStatusEnum;

  originalPrice?: number;
  shippingPrice?: number = 25;
  // TODO: Add stripe related information
}

export const GroupPurchaseSchema = SchemaFactory.createForClass(GroupPurchase);

// we need this index to find all group purchases for a user (in app)
GroupPurchaseSchema.index({ userId: 1 });
GroupPurchaseSchema.index({ offerId: 1 });

// Define virtual for offer population
GroupPurchaseSchema.virtual('offer', {
  ref: 'Offer',
  localField: 'offerId',
  foreignField: '_id',
  justOne: true,
});

// Define virtual for offer population
GroupPurchaseSchema.virtual('user', {
  ref: 'UserSchemaClass',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});
OfferSchema.virtual('originalPrice');
OfferSchema.virtual('shippingPrice');
