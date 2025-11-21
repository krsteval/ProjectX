import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return an schema entity directly in response.
import { HydratedDocument } from 'mongoose';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { Type } from 'class-transformer';

export type BrandSchemaDocument = HydratedDocument<BrandSchemaClass>;

@Schema({
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class BrandSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
  })
  name: string;

  @Prop({
    type: String,
  })
  description: string;

  // TODO: Delete this field
  @Prop({
    type: Number,
  })
  priority: number;

  @Prop({
    type: FileSchemaClass,
  })
  @Type(() => FileSchemaClass)
  photo?: FileSchemaClass | null;

  @Prop({
    type: String,
    default: 'All',
  })
  genderPreference: string;
}

export const BrandSchema = SchemaFactory.createForClass(BrandSchemaClass);
