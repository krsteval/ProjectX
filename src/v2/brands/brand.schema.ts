import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { IsString, IsUrl, MaxLength } from 'class-validator';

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
export class Brand extends Document {
  @Prop({ required: true, minlength: 2, maxlength: 36 })
  @IsString()
  name: string;

  @Prop({ required: false })
  @IsString()
  @MaxLength(255)
  description?: string;

  @Prop({ required: true })
  @IsUrl()
  @MaxLength(255)
  logoUrl: string;
}

export const BrandSchema = SchemaFactory.createForClass(Brand);

BrandSchema.index({ name: 1 }, { unique: true });
