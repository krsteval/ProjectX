import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { FileMapper } from '../../../../../files/infrastructure/persistence/document/mappers/file.mapper';
import { MarketingUserSchemaClass } from '../entities/marketing.user.schema';
import { MarketingUser } from '../../../../domain/marketing-user';

export class MarketingUserMapper {
  static toDomain(raw: MarketingUserSchemaClass): MarketingUser {
    const user = new MarketingUser();
    user.id = raw._id.toString();
    user.email = raw.email;
    user.country = raw.country;
    user.phone = raw.phone;
    user.firstName = raw.firstName;
    user.lastName = raw.lastName;
    if (raw.photo) {
      user.photo = FileMapper.toDomain(raw.photo);
    } else if (raw.photo === null) {
      user.photo = null;
    }
    user.favoriteProduct = raw.favoriteProduct;
    user.createdAt = raw.createdAt;
    user.updatedAt = raw.updatedAt;
    user.deletedAt = raw.deletedAt;
    return user;
  }

  static toPersistence(user: MarketingUser): MarketingUserSchemaClass {
    let photo: FileSchemaClass | undefined = undefined;

    if (user.photo) {
      photo = new FileSchemaClass();
      photo._id = user.photo.id;
      photo.path = user.photo.path;
    }
    const userEntity = new MarketingUserSchemaClass();
    if (user.id && typeof user.id === 'string') {
      userEntity._id = user.id;
    }
    userEntity.email = user.email;
    userEntity.country = user.country;
    userEntity.phone = user.phone;
    userEntity.firstName = user.firstName;
    userEntity.lastName = user.lastName;
    userEntity.photo = photo;
    userEntity.favoriteProduct = user.favoriteProduct;
    userEntity.createdAt = user.createdAt;
    userEntity.updatedAt = user.updatedAt;
    userEntity.deletedAt = user.deletedAt;
    return userEntity;
  }
}
