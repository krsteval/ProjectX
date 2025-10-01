import { OfferStatusEnum } from './types';
import moment from 'moment';

// console.log(moment().utc(), new Date());
// Query to get offers that are active
export const ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.ACTIVE,
  startsAt: { $lte: moment().utc() },
  expiresAt: { $gte: moment().utc() },
};

// Query to get offers that are upcoming but should be active
export const UPCOMING_TO_ACTIVE_OFFER_QUERY = {
  status: OfferStatusEnum.UPCOMING,
  startsAt: { $lte: moment().utc() },
  expiresAt: { $gte: moment().utc() },
};

// Query to get offers that are active but should be expired
export const ACTIVE_TO_EXPIRED_OFFER_QUERY = {
  status: OfferStatusEnum.ACTIVE,
  expiresAt: { $lte: moment().utc() },
};
