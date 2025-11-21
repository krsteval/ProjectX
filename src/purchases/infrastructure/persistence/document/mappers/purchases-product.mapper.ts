import { PurchasesProductItem } from '../../../../domain/purchases-product-item.model';
import { PurchasesProductSchemaClass } from '../entities/purchases-product.schema';

export class PurchasesProductMapper {
  static toDomain(raw: PurchasesProductSchemaClass): PurchasesProductItem {
    const product = new PurchasesProductItem();
    product.id = raw._id.toString();
    product.purchasesProducts = raw.purchasesProducts;
    product.dateOfExpiration = raw.dateOfExpiration;
    product.userId = raw.userId;
    product.totalAmount = 0;
    let confirmed = 0;
    product.completed = false;
    if (product.purchasesProducts) {
      for (let i = 0; i < product.purchasesProducts?.length; i++) {
        product.totalAmount +=
          product.purchasesProducts[i].priceInfo.finalPrice;
        // check if all items are completed
        if (product.purchasesProducts[i].dealConfirmed) {
          confirmed++;
        }
      }
      product.completed =
        product.purchasesProducts?.length > 0 &&
        confirmed == product.purchasesProducts?.length;
    }
    product.createdAt = raw.createdAt;
    product.updatedAt = raw.updatedAt;
    product.deletedAt = raw.deletedAt;
    return product;
  }

  static toPersistence(
    purchasesProductItem: PurchasesProductItem,
  ): PurchasesProductSchemaClass {
    const productEntity = new PurchasesProductSchemaClass();
    if (
      purchasesProductItem.id &&
      typeof purchasesProductItem.id === 'string'
    ) {
      productEntity._id = purchasesProductItem.id;
    }
    productEntity.totalAmount = 0;
    let confirmed = 0;
    productEntity.completed = false;
    if (productEntity.purchasesProducts) {
      for (let i = 0; i < productEntity.purchasesProducts?.length; i++) {
        productEntity.totalAmount +=
          productEntity.purchasesProducts[i].priceInfo.finalPrice;
        // check if all items are completed
        if (productEntity.purchasesProducts[i].dealConfirmed) {
          confirmed++;
        }
      }
      // after check if all items are completed
      productEntity.completed =
        productEntity.purchasesProducts?.length > 0 &&
        confirmed == productEntity.purchasesProducts?.length;
    }
    productEntity.purchasesProducts = purchasesProductItem.purchasesProducts;
    productEntity.dateOfExpiration = purchasesProductItem.dateOfExpiration;
    productEntity.userId = purchasesProductItem.userId;
    productEntity.createdAt = purchasesProductItem.createdAt;
    productEntity.updatedAt = purchasesProductItem.updatedAt;
    productEntity.deletedAt = purchasesProductItem.deletedAt;
    return productEntity;
  }
}
