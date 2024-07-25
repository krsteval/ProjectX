import { User } from './user';

export class MarketingUser extends User {
  phone: string | null;
  country: string | null;
  favoriteProduct: string | null;
}
