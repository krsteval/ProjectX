import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, now } from 'mongoose';

// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return an schema entity directly in response.
import { Type } from 'class-transformer';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import { BrandLink, BrandMetadata } from '../../../../domain/brand.model';

export type BrandSchemaDocument = HydratedDocument<BrandSchemaClass>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class BrandSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
    unique: true,
  })
  suggestionType: string | null;
  @Prop({
    type: String,
  })
  description: string | null;

  @Prop({
    type: String,
  })
  name: string | null;

  @Prop({
    type: FileSchemaClass,
  })
  @Type(() => FileSchemaClass)
  photo?: FileSchemaClass | null;

  @Prop({
    type: BrandLink,
  })
  link?: BrandLink | null;

  @Prop({
    type: BrandMetadata,
  })
  metadata?: BrandMetadata;

  @Prop({ default: now })
  createdAt: Date;

  @Prop({ default: now })
  updatedAt: Date;

  @Prop()
  deletedAt: Date;
}

export const BrandSchema = SchemaFactory.createForClass(BrandSchemaClass);
