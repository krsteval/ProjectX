import { OfferStatusEnum } from './types';

// Query to get offers that are active
export const ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.ACTIVE,
  startsAt: { $lte: new Date(Date.now() - 90_000) },
  expiresAt: { $gte: new Date(Date.now() + 90_000) },
};

// Query to get offers that are upcoming but should be active
export const UPCOMING_TO_ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.UPCOMING,
  startsAt: { $lte: new Date(Date.now() - 90_000) },
  expiresAt: { $gte: new Date(Date.now() + 90_000) },
};

// Query to get offers that are active but should be expired
export const ACTIVE_TO_EXPIRED_OFFER_QUERY = {
  status: { $in: [OfferStatusEnum.ACTIVE, OfferStatusEnum.UPCOMING] },
  expiresAt: { $lte: new Date(Date.now() - 90_000) },
};
