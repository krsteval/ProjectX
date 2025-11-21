import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import {
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUrl,
} from 'class-validator';
import { GenderEnum, SeasonEnum } from './types';

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_, ret) => {
      ret.id = ret._id.toString();
      delete ret._id;
      return ret;
    },
  },
})
export class Product extends Document {
  @Prop({ required: true, minlength: 2, maxlength: 64 })
  @IsString()
  name: string;

  @Prop({ required: true })
  @IsString()
  categoryId: string;

  @Prop({ required: true })
  @IsString()
  categoryName: string;

  @Prop({ required: true })
  @IsString()
  brandId: string;

  @Prop({ required: true })
  @IsString()
  brandName: string;

  @Prop({ required: true, minlength: 2, maxlength: 555 })
  @IsString()
  description: string;

  @Prop({ required: false, minlength: 2, maxlength: 255 })
  @IsString()
  shortDescription?: string;

  @Prop({ required: true, enum: GenderEnum })
  gender: GenderEnum;

  @Prop({ required: true, minlength: 3, maxlength: 16 })
  @IsString()
  baseColor: string;

  // We will use this to filter products by season (show products for a specific season)
  @Prop({ required: true, enum: SeasonEnum })
  season: SeasonEnum;

  @Prop({ required: true, min: 0, max: 999999 })
  @IsNumber()
  retailPrice: number;

  @Prop({ required: true, min: 0, max: 999999 })
  @IsNumber()
  price: number;

  @Prop({ required: true, type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  sizes: string[];

  @Prop({ required: true, type: [String] })
  @IsArray()
  @IsUrl({}, { each: true })
  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  images: string[];

  // Extra information about the product
  @Prop({ required: false })
  details?: string;

  @Prop({ required: false })
  compositionAndCare?: string;

  @Prop({ required: false })
  deliveryAndReturns?: string;

  @Prop({ required: false })
  sizeGuide?: string;

  @Prop({ required: false })
  compositionCare?: string;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.index({ name: 1 });
ProductSchema.index({ categoryName: 1 });
ProductSchema.index({ brandName: 1 });
