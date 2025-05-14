import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { IsString, IsUrl } from 'class-validator';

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
export class Brand extends Document {
  @Prop({ required: true, minlength: 2, maxlength: 36 })
  @IsString()
  name: string;

  @Prop({ required: false, minlength: 2, maxlength: 555 })
  @IsString()
  description?: string;

  @Prop({ required: true, maxlength: 1024 })
  @IsUrl()
  logoUrl: string;
}

export const BrandSchema = SchemaFactory.createForClass(Brand);

BrandSchema.index({ name: 1 }, { unique: true });
