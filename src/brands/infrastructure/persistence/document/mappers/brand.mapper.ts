import { BrandSchemaClass } from '../entities/brand.schema';
import { Brand } from '../../../../domain/brand';
import { FileMapper } from '../../../../../files/infrastructure/persistence/document/mappers/file.mapper';
import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';

export class BrandMapper {
  static toDomain(raw: BrandSchemaClass): Brand {
    const brand = new Brand();
    brand.id = raw._id.toString();
    brand.name = raw.name;
    brand.description = raw.description;
    brand.priority = raw.priority;
    brand.genderPreference = raw.genderPreference;
    if (raw.photo) {
      brand.photo = FileMapper.toDomain(raw.photo);
    } else if (raw.photo === null) {
      brand.photo = null;
    }
    return brand;
  }
  static toPersistence(brand) {
    const brandEntity = new BrandSchemaClass();
    if (brand.id) {
      brandEntity._id = brand.id;
    }
    brandEntity.name = brand.name;
    brandEntity.description = brand.description;

    let photo: FileSchemaClass | undefined = undefined;

    if (brand.photo) {
      photo = new FileSchemaClass();
      photo._id = brand.photo.id;
      photo.path = brand.photo.path;
    }
    brandEntity.photo = photo;
    brandEntity.genderPreference = brand.genderPreference;
    brandEntity.priority = brand.priority;
    return brandEntity;
  }
}
