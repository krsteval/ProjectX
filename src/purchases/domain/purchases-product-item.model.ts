import { ProductItem } from '../../products/domain/product-item.model';
export class PurchasesProducts extends ProductItem {
  joinedOn: Date;
  dealConfirmed: boolean;
}
export class PurchasesProductItem {
  id: number | string;
  userId: number | string;
  purchasesProducts: PurchasesProducts[] | null;
  totalAmount: number | 0;
  dateOfExpiration: Date;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}
