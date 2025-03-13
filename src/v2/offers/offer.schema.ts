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
  // The discriminatorKey allows Mongoose to store and retrieve different models 
  // that inherit from the same base schema (Product in this case)
  discriminatorKey: 'type',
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
}

export const OfferSchema = SchemaFactory.createForClass(Offer);

// Indexes coming from the Product schema
// ProductSchema.index({ name: 1 });
// ProductSchema.index({ categoryName: 1 });
// ProductSchema.index({ brandName: 1 });
OfferSchema.index({ status: 1 });

OfferSchema.index({
  status: 1,
  startsAt: 1,
  expiresAt: 1,
});
