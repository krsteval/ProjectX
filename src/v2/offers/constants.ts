import { OfferStatusEnum } from './types';
import moment from 'moment';

// Query to get offers that are active
export const ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.ACTIVE,
  startsAt: { $lte: moment().utc().toDate() },
  expiresAt: { $gte: moment().utc().toDate() },
};

// Query to get offers that are upcoming but should be active
export const UPCOMING_TO_ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.UPCOMING,
  startsAt: { $lte: moment().utc().toDate() },
  expiresAt: { $gte: moment().utc().toDate() },
};

// Query to get offers that are active but should be expired
export const ACTIVE_TO_EXPIRED_OFFER_QUERY = {
  status: OfferStatusEnum.ACTIVE,
  expiresAt: { $lte: moment().utc().toDate() },
};
