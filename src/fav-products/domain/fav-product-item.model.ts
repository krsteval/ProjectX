import { ProductItem } from '../../products/domain/product-item.model';

export class FavProductItem {
  id: number | string;
  products: ProductItem[] | null;
  userId: number | string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}
