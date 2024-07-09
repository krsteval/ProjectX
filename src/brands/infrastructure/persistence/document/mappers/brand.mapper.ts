import { BrandSchemaClass } from '../entities/brand.schema';
import { Brand } from '../../../../domain/brand';

export class BrandMapper {
  static toDomain(raw: BrandSchemaClass): Brand {
    const brand = new Brand();
    brand.id = raw._id.toString();
    brand.name = raw.name;
    return brand;
  }
  static toPersistence(brand) {
    const fileEntity = new BrandSchemaClass();
    if (brand.id) {
      fileEntity._id = brand.id;
    }
    fileEntity.name = brand.name;
    return fileEntity;
  }
}
