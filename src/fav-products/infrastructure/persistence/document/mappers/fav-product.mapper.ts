import { FavProductItem } from '../../../../domain/fav-product-item.model';
import { FavProductSchemaClass } from '../entities/fav-product.schema';

export class FavProductMapper {
  static toDomain(raw: FavProductSchemaClass): FavProductItem {
    const product = new FavProductItem();
    product.id = raw._id.toString();
    product.products = raw.products;
    product.userId = raw.userId;

    product.createdAt = raw.createdAt;
    product.updatedAt = raw.updatedAt;
    product.deletedAt = raw.deletedAt;
    return product;
  }

  static toPersistence(product: FavProductItem): FavProductSchemaClass {
    const productEntity = new FavProductSchemaClass();
    if (product.id && typeof product.id === 'string') {
      productEntity._id = product.id;
    }
    productEntity.products = product.products;
    productEntity.userId = product.userId;
    productEntity.createdAt = product.createdAt;
    productEntity.updatedAt = product.updatedAt;
    productEntity.deletedAt = product.deletedAt;
    return productEntity;
  }
}
