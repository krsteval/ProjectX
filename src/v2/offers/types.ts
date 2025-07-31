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
