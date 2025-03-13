export enum OfferStatusEnum {
  // BEFORE STATES
  UPCOMING = 'upcoming', // Published but startsAt is in the future (User can't see the offer yet)
  // DURING STATES
  ACTIVE = 'active', // Published and startsAt is in the past (User can see the offer and buy)
  // AFTER STATES
  COMPLETED = 'completed', // Users bought all the items (User can't see the offer anymore)
  CLOSED = 'closed', // Closed by the admin (User can't see the offer anymore)
  EXPIRED = 'expired', // expiresAt is in the past and users didn't buy all the items (User can't see the offer anymore)
}
