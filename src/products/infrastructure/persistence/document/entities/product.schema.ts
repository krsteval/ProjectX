import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, now } from 'mongoose';

// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return a schema entity directly in response.
import { Type } from 'class-transformer';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import {
  ProductItem,
  ProductItemAvailableSizes,
  ProductItemPriceInfo,
} from '../../../../domain/product-item.model';
import { Brand } from '../../../../../brands/domain/brand';
import { FileType } from '../../../../../files/domain/file';

export type ProductSchemaDocument = HydratedDocument<ProductSchemaClass>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class ProductSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
  })
  productDisplayName: string;
  @Prop({
    type: String,
  })
  shortDescription: string | null;

  @Prop({
    type: Number,
  })
  merchantId: number | null;

  @Prop({
    type: FileSchemaClass,
  })
  @Type(() => FileSchemaClass)
  photo?: FileSchemaClass | null;

  @Prop({
    type: [FileType],
  })
  @Type(() => FileType)
  gallery?: [FileType] | [];

  @Prop({
    type: String,
  })
  gender: string | null;

  @Prop({
    type: String,
  })
  masterCategory: string;

  @Prop({
    type: String,
  })
  merchandiseLabel: string | null;

  @Prop({
    type: String,
  })
  subCategory: string;

  @Prop({
    type: String,
  })
  articleType: string | null;

  @Prop({
    type: Number,
  })
  stockTotal: number;

  @Prop({
    type: String,
  })
  baseColour: string;

  @Prop({
    type: String,
  })
  season: string | null;

  @Prop({
    type: String,
  })
  stripeProductId: string | null;

  @Prop({
    type: Number,
  })
  year: number | null;

  @Prop({
    type: Boolean,
  })
  isCustomizable: boolean;

  @Prop({
    type: Boolean,
  })
  isForMembers: boolean;

  @Prop({
    type: Boolean,
  })
  outOfStock: boolean;

  @Prop({
    type: String,
  })
  usage: string | null;

  @Prop({
    type: String,
  })
  url: string | null;

  @Prop({
    type: String,
    default: null,
  })
  itemLocation?: string | null;

  @Prop({
    type: String,
    default: null,
  })
  referenceNumber?: string | null;

  @Prop({
    type: String,
    default: null,
  })
  description?: string | null;

  @Prop({
    type: Brand,
  })
  brand: Brand | null;

  @Prop({
    type: ProductItemAvailableSizes,
  })
  availableSizes: ProductItemAvailableSizes[] | [];

  @Prop({
    type: [ProductItem],
  })
  similarItems: ProductItem[] | [];

  @Prop({
    type: ProductItemPriceInfo,
  })
  priceInfo: ProductItemPriceInfo;

  @Prop({ default: now })
  dateOfExpiration: Date;

  @Prop({
    type: Number,
  })
  numberLeftToConfirmDeal: number;

  @Prop({ default: now })
  createdAt: Date;

  @Prop({ default: now })
  updatedAt: Date;

  @Prop()
  deletedAt: Date;
}

export const ProductSchema = SchemaFactory.createForClass(ProductSchemaClass);
ProductSchema.index({ 'brand.id': 1 });
