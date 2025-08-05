export enum OfferPurchaseStatusEnum {
  // BEFORE STATES
  UNFILLED = 'Unfilled', // initial state nothing field
  // DURING STATES
  FILLED = 'Filled', // we have Tracking Number and Shipping Carrier
}
export enum PurchaseStatusEnum {
  // BEFORE STATES
  PENDING = 'pending', // initial state when one purchase is made
  // DURING STATES
  CONFIRMED = 'confirmed', // we have sold all offer sizes

  CANCELED = 'canceled', // we have an offer that is expired or canceled
}
export enum ShippingCarrierStatusEnum {
  DHL = 'DHL',
  FEDEX = 'FEDEX',
  UPS = 'UPS',
}
export enum DeliveryMethodStatusEnum {
  STANDARD = 'standard',
  EXPEDITE = 'expedite',
  FREE_SHIPPING = 'free_shipping',
  PRIORITY = 'priority',
}
export enum OfferStatusEnum {
  // BEFORE STATES
  UPCOMING = 'upcoming', // Published but startsAt is in the future (User can't see the offer yet)
  // DURING STATES
  ACTIVE = 'active', // Published and startsAt is in the past (User can see the offer and buy)
  // AFTER STATES
  COMPLETED = 'completed', // Users bought all the items or admin closed the offer. Users will get their items and users can't see the offer anymore.
  CANCELED = 'canceled', // Canceled by the admin (User can't see the offer anymore, users will NOT get their items)
  EXPIRED = 'expired', // expiresAt is in the past and users didn't buy all the items (User can't see the offer anymore)
}

// Use for admin update offer actions
export enum AdminAllowedOfferStatusEnum {
  ACTIVE = OfferStatusEnum.ACTIVE,
  COMPLETED = OfferStatusEnum.COMPLETED,
  CANCELED = OfferStatusEnum.CANCELED,
}

export enum FootwearSize {
  SIZE_38 = 38,
  SIZE_39 = 39,
  SIZE_40 = 40,
  SIZE_41 = 41,
  SIZE_42 = 42,
  SIZE_43 = 43,
  SIZE_44 = 44,
  SIZE_45 = 45,
  SIZE_46 = 46,
}

export enum LetterSize {
  XS = 'XS',
  S = 'S',
  M = 'M',
  L = 'L',
  XL = 'XL',
}

export enum TopSize {
  XS = 'XS',
  S = 'S',
  M = 'M',
  L = 'L',
  XL = 'XL',
  XXL = 'XXL',
}

export enum DressSize {
  SIZE_32 = 32,
  SIZE_34 = 34,
  SIZE_36 = 36,
  SIZE_38 = 38,
  SIZE_40 = 40,
  SIZE_42 = 42,
}
export const deliveryMethods = [
  {
    id: 'b6b63151-9a0e-4c60-96b0-std01',
    title: 'Standard',
    description: 'Ships in 5 to 7 business days',
    type: DeliveryMethodStatusEnum.STANDARD,
    price: 25,
    minAmount: 250,
  },
  {
    id: 'a3f03197-b2e9-4dac-91d5-exp01',
    title: 'Expedited',
    description: 'Ships in 1 business day',
    type: DeliveryMethodStatusEnum.EXPEDITE,
    price: 45,
    minAmount: 100,
  },
  {
    id: 'ce0e43ca-cd14-4fbf-b684-free01',
    title: 'Free Shipping',
    description: 'Ships takes 8-10 business days',
    type: DeliveryMethodStatusEnum.FREE_SHIPPING,
    price: 0,
    minAmount: 500,
  },
  {
    id: '1a9eb1b7-eb72-477d-98cf-prio01',
    title: 'Priority',
    description: 'Ships in 2 business days',
    type: DeliveryMethodStatusEnum.PRIORITY,
    price: 35,
    minAmount: 400,
  },
];

export const deliveryMethodMap = new Map(
  deliveryMethods.map((item) => [item.id, item]),
);
