import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, now } from 'mongoose';

// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return a schema entity directly in response.
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import { PurchasesProducts } from '../../../../domain/purchases-product-item.model';

export type PurchasesProductSchemaDocument =
  HydratedDocument<PurchasesProductSchemaClass>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class PurchasesProductSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
  })
  userId: string | number;

  @Prop({
    type: Number,
  })
  totalAmount: number;

  @Prop({
    type: Boolean,
  })
  completed: boolean;

  @Prop({
    type: Number,
  })
  numberLeftToConfirmDeal: number;

  @Prop({
    type: [PurchasesProducts],
  })
  purchasesProducts: PurchasesProducts[] | null;

  @Prop({ default: now })
  dateOfExpiration: Date;
  @Prop({ default: now })
  createdAt: Date;

  @Prop({ default: now })
  updatedAt: Date;

  @Prop()
  deletedAt: Date;
}

export const PurchasesProductSchema = SchemaFactory.createForClass(
  PurchasesProductSchemaClass,
);
