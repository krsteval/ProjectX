import { FileSchemaClass } from '../../../../../files/infrastructure/persistence/document/entities/file.schema';
import { FileMapper } from '../../../../../files/infrastructure/persistence/document/mappers/file.mapper';
import { ProductSchemaClass } from '../entities/product.schema';
import { ProductItem } from '../../../../domain/product-item.model';
import { Brand } from '../../../../../brands/domain/brand';

export class ProductMapper {
  static toDomain(raw: ProductSchemaClass): ProductItem {
    const product = new ProductItem();
    product.id = raw._id.toString();
    product.productDisplayName = raw.productDisplayName;
    product.shortDescription = raw.shortDescription;
    // product.merchantId = raw.merchantId;
    product.gender = raw.gender;
    product.masterCategory = raw.masterCategory;
    product.subCategory = raw.subCategory;
    product.articleType = raw.articleType;
    product.baseColour = raw.baseColour;
    product.stripeProductId = raw.stripeProductId;
    // product.season = raw.season;
    // product.year = raw.year;
    // product.usage = raw.usage;
    product.url = raw.url;
    if (raw.photo) {
      product.photo = FileMapper.toDomain(raw.photo);
    } else if (raw.photo === null) {
      product.photo = null;
    }
    if (raw.gallery === null) {
      raw.gallery = [];
    } else {
      product.gallery = raw.gallery;
    }
    product.brand = raw.brand;

    product.priceInfo = raw.priceInfo;
    // product.merchandiseLabel = raw.merchandiseLabel;
    product.isCustomizable = raw.isCustomizable;
    product.availableSizes = raw.availableSizes;
    product.stockTotal = raw.stockTotal;
    product.isForMembers = raw.isForMembers;
    product.outOfStock = raw.outOfStock;
    product.dateOfExpiration = raw.dateOfExpiration;

    product.similarItems = raw.similarItems;
    product.referenceNumber = raw.referenceNumber;
    product.description = raw.description;

    product.createdAt = raw.createdAt;
    product.updatedAt = raw.updatedAt;
    product.deletedAt = raw.deletedAt;
    return product;
  }

  static toPersistence(product: ProductItem): ProductSchemaClass {
    let brand: Brand | undefined = undefined;

    if (product.brand) {
      brand = new Brand();
      brand.id = product.brand.id;
    }

    let photo: FileSchemaClass | undefined = undefined;

    if (product.photo) {
      photo = new FileSchemaClass();
      photo._id = product.photo.id;
      photo.path = product.photo.path;
    }

    const productEntity = new ProductSchemaClass();
    if (product.id && typeof product.id === 'string') {
      productEntity._id = product.id;
    }
    productEntity.productDisplayName = product.productDisplayName;
    productEntity.shortDescription = product.shortDescription;
    // productEntity.merchantId = product.merchantId;
    productEntity.gender = product.gender;
    productEntity.masterCategory = product.masterCategory;
    productEntity.subCategory = product.subCategory;
    productEntity.articleType = product.articleType;
    productEntity.baseColour = product.baseColour;
    // productEntity.season = product.season;
    // productEntity.year = product.year;
    // productEntity.usage = product.usage;
    productEntity.url = product.url;
    productEntity.gallery = product.gallery;
    productEntity.stripeProductId = product.stripeProductId || null;

    productEntity.brand = product.brand;
    productEntity.photo = photo;

    productEntity.priceInfo = product.priceInfo;
    // productEntity.merchandiseLabel = product.merchandiseLabel;
    productEntity.isCustomizable = product.isCustomizable;
    productEntity.availableSizes = product.availableSizes;
    productEntity.stockTotal = product.stockTotal;
    productEntity.isForMembers = product.isForMembers;
    productEntity.outOfStock = product.outOfStock;
    productEntity.dateOfExpiration = product.dateOfExpiration;
    productEntity.referenceNumber = product.referenceNumber;
    productEntity.description = product.description;

    productEntity.similarItems = product.similarItems;
    productEntity.itemLocation = product.itemLocation;

    productEntity.createdAt = product.createdAt;
    productEntity.updatedAt = product.updatedAt;
    productEntity.deletedAt = product.deletedAt;
    return productEntity;
  }
}
