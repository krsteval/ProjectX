export interface ProductItem {
  id: number;
  shortDescription: string;
  merchantId: number;
  brand: ProductItemBrand;
  gender: string;
  images: ProductItemImages;
  priceInfo: ProductItemPriceInfo;
  merchandiseLabel: string;
  merchandiseLabelField: string;
  isCustomizable: boolean;
  availableSizes: ProductItemAvailableSizes[];
  stockTotal: number;
  url: string;
  isForMembers: boolean;
  type: string;
  properties: ProductItemProperties;
}
export interface ProductItemBrand {
  id: number;
  name: string;
}
export interface ProductItemImages {
  cutOut: string;
  model: string;
}
export interface ProductItemPriceInfo {
  formattedFinalPrice: string;
  formattedInitialPrice: string;
  finalPrice: number;
  initialPrice: number;
  currencyCode: string;
  isOnSale: boolean;
}
export interface ProductItemAvailableSizes {
  scaleId: number;
  size: string;
}
export interface ProductItemProperties {
  rankingTrackingId: string;
}
