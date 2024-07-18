import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, now } from 'mongoose';

// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return a schema entity directly in response.
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import { ProductItem } from '../../../../../products/domain/product-item.model';

export type FavProductSchemaDocument = HydratedDocument<FavProductSchemaClass>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class FavProductSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
  })
  userId: string | number;

  @Prop({
    type: [ProductItem],
  })
  products: ProductItem[] | null;

  @Prop({ default: now })
  dateOfExpiration: Date;
  @Prop({ default: now })
  createdAt: Date;

  @Prop({ default: now })
  updatedAt: Date;

  @Prop()
  deletedAt: Date;
}

export const FavProductSchema = SchemaFactory.createForClass(
  FavProductSchemaClass,
);
