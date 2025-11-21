import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { IsBoolean, IsString } from 'class-validator';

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
export class Channel extends Document {
  @Prop({ required: true, minlength: 2, maxlength: 256 })
  @IsString()
  channelId: string;

  @Prop({ required: false, maxlength: 1024 })
  @IsString()
  description?: string;

  @Prop({ required: false, maxlength: 1024, default: '' })
  @IsString()
  inviteLink: string;

  @Prop({ required: false, default: true })
  @IsBoolean()
  isActive: boolean;
}

export const ChannelsSchema = SchemaFactory.createForClass(Channel);

ChannelsSchema.index({ channelId: 1 }, { unique: true });
