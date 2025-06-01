import { Exclude, Expose } from 'class-transformer';
import { FileType } from '../../files/domain/file';
import { Role } from '../../roles/domain/role';
import { Status } from '../../statuses/domain/status';
import { ProductItem } from '../../products/domain/product-item.model';
import { CreateBrandDto } from '../../v2/brands/brands.dto';

export class User {
  id: number | string;

  @Expose({ groups: ['me', 'admin'] })
  email: string | null;

  @Exclude({ toPlainOnly: true })
  password?: string;

  @Exclude({ toPlainOnly: true })
  previousPassword?: string;

  @Expose({ groups: ['me', 'admin'] })
  provider: string;

  @Expose({ groups: ['me', 'admin'] })
  socialId?: string | null;

  @Expose({ groups: ['me', 'admin'] })
  favProducts?: ProductItem[] | null | [];

  @Expose({ groups: ['me', 'admin'] })
  productBag?: ProductItem[] | null; // filter them by expiration date

  @Expose({ groups: ['me', 'admin'] })
  favoriteBrands?: CreateBrandDto[] | [] | null;

  @Expose({ groups: ['me', 'admin'] })
  preferredSizesTop?: string[] | [] | null;

  @Expose({ groups: ['me', 'admin'] })
  preferredSizesBottoms?: string[] | [] | null;

  @Expose({ groups: ['me', 'admin'] })
  preferredSizesShoes?: string[] | [] | null;

  language?: string | null;
  region?: string | null;
  describeYourself?: string | null;
  shoppingPreference?: string[] | [] | null;

  firstName: string | null;
  lastName: string | null;
  photo?: FileType | null;
  role?: Role | null;
  status?: Status;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
  gender?: string | null;
  address?: string | null;
  address2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  phone?: string | null;

  additionalSteps?: boolean | false;
  country?: string | null;
  dateOfBirthday?: Date | null;

  pushNotification?: boolean | false;
  lastLogin?: Date | null;
  platformType?: string | null;

}
