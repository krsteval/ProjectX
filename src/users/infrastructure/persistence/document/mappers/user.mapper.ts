import { User } from '../../../../domain/user';
import { UserSchemaClass } from '../entities/user.schema';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { FileMapper } from '../../../../../files/infrastructure/persistence/document/mappers/file.mapper';
import { Role } from '../../../../../roles/domain/role';
import { Status } from '../../../../../statuses/domain/status';

export class UserMapper {
  static toDomain(raw: UserSchemaClass): User {
    const user = new User();
    user.id = raw._id.toString();
    user.email = raw.email;
    user.password = raw.password;
    user.previousPassword = raw.previousPassword;
    user.provider = raw.provider;
    user.socialId = raw.socialId;
    user.firstName = raw.firstName;
    user.lastName = raw.lastName;
    if (raw.photo) {
      user.photo = FileMapper.toDomain(raw.photo);
    } else if (raw.photo === null) {
      user.photo = null;
    }
    user.gender = raw.gender;
    user.role = raw.role;
    user.status = raw.status;
    user.createdAt = raw.createdAt;
    user.updatedAt = raw.updatedAt;
    user.deletedAt = raw.deletedAt;
    // user.favProducts = raw.favProducts;
    // user.productBag = raw.productBag ? raw.productBag : [];

    user.address = raw.address ? raw.address : '';
    user.address2 = raw.address2 ? raw.address2 : '';
    user.phone = raw.phone ? raw.phone : '';
    user.city = raw.city ? raw.city : '';
    user.state = raw.state ? raw.state : '';
    user.postalCode = raw.postalCode ? raw.postalCode : '';
    user.country = raw.country ? raw.country : '';
    user.dateOfBirthday = raw.dateOfBirthday ? raw.dateOfBirthday : null;

    user.favoriteBrands = raw.favoriteBrands;
    user.preferredSizesTop = raw.preferredSizesTop;
    user.preferredSizesBottoms = raw.preferredSizesBottoms;
    user.preferredSizesShoes = raw.preferredSizesShoes;
    user.language = raw.language ? raw.language : 'English (USA)';
    user.region = raw.region ? raw.region : 'United States';
    user.describeYourself = raw.describeYourself ? raw.describeYourself : '';
    user.shoppingPreference = raw.shoppingPreference
      ? raw.shoppingPreference
      : [];

    user.additionalSteps = raw.additionalSteps;

    user.platformType = raw.platformType ? raw.platformType : 'IOS';
    user.lastLogin = raw.lastLogin;
    user.pushNotification = raw.pushNotification;

    return user;
  }

  static toPersistence(user: User): UserSchemaClass {
    let role: Role | undefined = undefined;

    if (user.role) {
      role = new Role();
      role.id = user.role.id;
    }

    let photo: FileSchemaClass | undefined = undefined;

    if (user.photo) {
      photo = new FileSchemaClass();
      photo._id = user.photo.id;
      photo.path = user.photo.path;
    }

    let status: Status | undefined = undefined;

    if (user.status) {
      status = new Status();
      status.id = user.status.id;
    }

    const userEntity = new UserSchemaClass();
    if (user.id && typeof user.id === 'string') {
      userEntity._id = user.id;
    }
    userEntity.email = user.email;
    userEntity.password = user.password;
    userEntity.previousPassword = user.previousPassword;
    userEntity.provider = user.provider;
    userEntity.socialId = user.socialId;
    userEntity.firstName = user.firstName;
    userEntity.lastName = user.lastName;
    userEntity.photo = photo;
    userEntity.role = role;
    userEntity.status = status;
    userEntity.gender = user.gender;
    userEntity.createdAt = user.createdAt;
    userEntity.updatedAt = user.updatedAt;
    userEntity.deletedAt = user.deletedAt;
    // userEntity.favProducts = user.favProducts;
    // userEntity.productBag = user.productBag;

    userEntity.favoriteBrands = user.favoriteBrands;
    userEntity.preferredSizesTop = user.preferredSizesTop;
    userEntity.preferredSizesBottoms = user.preferredSizesBottoms;
    userEntity.preferredSizesShoes = user.preferredSizesShoes;
    userEntity.language = user.language ? user.language : 'English (USA)';
    userEntity.region = user.region ? user.region : 'United States';
    userEntity.describeYourself = user.describeYourself;
    userEntity.shoppingPreference = user.shoppingPreference;
    userEntity.additionalSteps = user.additionalSteps
      ? user.additionalSteps
      : false;

    userEntity.address = user.address;
    userEntity.address2 = user.address2;
    userEntity.phone = user.phone;
    userEntity.city = user.city;
    userEntity.state = user.state;
    userEntity.postalCode = user.postalCode;
    userEntity.country = user.country ? user.country : '';
    userEntity.dateOfBirthday = user.dateOfBirthday
      ? user.dateOfBirthday
      : null;

    userEntity.platformType = user.platformType;
    userEntity.pushNotification = user.pushNotification;
    userEntity.lastLogin = user.lastLogin;

    return userEntity;
  }
}
