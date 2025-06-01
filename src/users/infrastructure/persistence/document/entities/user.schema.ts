import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, now } from 'mongoose';

// We use class-transformer in schema and domain entity.
// We duplicate these rules because you can choose not to use adapters
// in your project and return an schema entity directly in response.
import { Exclude, Expose, Type } from 'class-transformer';
import { AuthProvidersEnum } from '../../../../../auth/auth-providers.enum';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { Role } from '../../../../../roles/domain/role';
import { Status } from '../../../../../statuses/domain/status';
import { EntityDocumentHelper } from '../../../../../utils/document-entity-helper';
import { ProductItem } from '../../../../../products/domain/product-item.model';
import { CreateBrandDto } from '../../../../../v2/brands/brands.dto';

export type UserSchemaDocument = HydratedDocument<UserSchemaClass>;

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    getters: true,
  },
})
export class UserSchemaClass extends EntityDocumentHelper {
  @Prop({
    type: String,
    unique: true,
  })
  @Expose({ groups: ['me', 'admin'], toPlainOnly: true })
  email: string | null;

  @Exclude({ toPlainOnly: true })
  @Prop()
  password?: string;

  @Exclude({ toPlainOnly: true })
  previousPassword?: string;

  @Expose({ groups: ['me', 'admin'], toPlainOnly: true })
  @Prop({
    default: AuthProvidersEnum.email,
  })
  provider: string;

  @Expose({ groups: ['me', 'admin'], toPlainOnly: true })
  @Prop({
    type: String,
    default: null,
  })
  socialId?: string | null;

  @Prop({
    type: String,
  })
  firstName: string | null;

  @Prop({
    type: String,
  })
  lastName: string | null;

  @Prop({
    type: FileSchemaClass,
  })
  @Type(() => FileSchemaClass)
  photo?: FileSchemaClass | null;

  @Prop({
    type: Role,
  })
  role?: Role | null;

  @Prop({
    type: Status,
  })
  status?: Status;

  @Prop({
    type: String,
  })
  address?: string | null;

  @Prop({
    type: String,
  })
  address2?: string | null;

  @Prop({
    type: String,
  })
  city?: string | null;

  @Prop({
    type: String,
  })
  state?: string | null;

  @Prop({
    type: String,
  })
  postalCode?: string | null;

  @Prop({
    type: String,
  })
  phone?: string | null;

  @Prop({
    type: String,
  })
  gender?: string | null;

  createdAt: Date;

  @Prop({
    type: String,
  })
  country?: string | null;

  @Prop({
    type: Date,
  })
  dateOfBirthday: Date | null;

  @Prop({ default: now })
  updatedAt: Date;

  @Prop()
  deletedAt: Date;

  @Prop({
    type: [ProductItem],
  })
  @Type(() => ProductItem)
  favProducts?: ProductItem[] | null | [];

  @Prop({
    type: [ProductItem],
  })
  @Type(() => ProductItem)
  productBag?: ProductItem[] | null | [];

  @Prop({
    type: [CreateBrandDto],
  })
  @Type(() => CreateBrandDto)
  favoriteBrands?: CreateBrandDto[] | [] | null;

  @Prop({
    type: [String],
  })
  preferredSizesTop?: string[] | [] | null;

  @Prop({
    type: [String],
  })
  preferredSizesBottoms?: string[] | [] | null;

  @Prop({
    type: [String],
  })
  preferredSizesShoes?: string[] | [] | null;

  @Prop({
    type: String,
  })
  language?: string | 'English (USA)';

  @Prop({
    type: String,
  })
  region?: string | 'United States';

  @Prop({
    type: String,
  })
  describeYourself?: string | null;

  @Prop({
    type: [String],
  })
  shoppingPreference?: string[] | [] | null;

  @Prop({
    type: Boolean,
    default: false,
  })
  additionalSteps: boolean;

  @Prop({
    type: Boolean,
    default: false,
  })
  pushNotification?: boolean;

  @Prop({
    type: Date,
    default: new Date(),
  })
  lastLogin?: Date | null;

  @Prop({
    type: String,
    default: 'IOS',
  })
  platformType?: string | null;
}

export const UserSchema = SchemaFactory.createForClass(UserSchemaClass);

UserSchema.virtual('previousPassword').get(function () {
  return this.password;
});

UserSchema.index({ 'role.id': 1 });
