import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Product } from '../products/product.schema';
import { OfferStatusEnum } from './types';
import { IsDate } from 'class-validator';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret._id;
      delete ret._id;
      return ret;
    },
  },
})
export class Offer extends Product {
  @Prop({
    required: true,
    validate: {
      validator: function (value: Date) {
        return value > new Date();
      },
      message: 'Expiration date (expiresAt) must be in the future',
    },
  })
  @IsDate()
  expiresAt: Date;

  @Prop({
    required: true,
    validate: {
      validator: function (value: Date) {
        return value > new Date();
      },
      message: 'Start date (startsAt) must be in the future',
    },
  })
  @IsDate()
  startsAt: Date;

  @Prop({ required: true, enum: OfferStatusEnum })
  status: OfferStatusEnum;
}

export const OfferSchema = SchemaFactory.createForClass(Offer);

OfferSchema.index({ name: 1, category: 1, brandName: 1, status: 1 });
