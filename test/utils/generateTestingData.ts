import { SeasonEnum } from '../../src/v2/products/types';
import { Types } from 'mongoose';
import { GenderEnum } from '../../src/v2/products/types';
import { CreateProductDto } from '../../src/v2/products/products.dto';
import { CreateBrandDto } from '../../src/v2/brands/brands.dto';
import { CreateOfferDto } from '../../src/v2/offers/offers.dto';

export function generateBrandData(): CreateBrandDto {
  return {
    name: `E2E:Brand ${new Types.ObjectId().toString()}`,
    description: 'Test Description',
    logoUrl: 'https://via.placeholder.com/150',
  };
}

export function generateProductData({
  brandId,
  categoryId,
}: {
  brandId: Types.ObjectId;
  categoryId: string;
}): CreateProductDto {
  return {
    brandId: brandId.toString(),
    categoryId,
    name: `E2E:Product ${new Types.ObjectId().toString()}`,
    description: 'Test Description',
    price: 100,
    retailPrice: 120,
    gender: GenderEnum.UNISEX,
    season: SeasonEnum.SPRING_SUMMER,
    images: [
      'https://via.placeholder.com/150',
      'https://via.placeholder.com/150',
    ],
    baseColor: 'red',
    sizes: ['S', 'M', 'L'],
  };
}

export function generateOfferData({
  brandId,
  categoryId,
}: {
  brandId: Types.ObjectId;
  categoryId: string;
}): CreateOfferDto {
  const product = generateProductData({
    brandId,
    categoryId,
  });

  const THIRTY_DAYS_IN_MS = 1000 * 60 * 60 * 24 * 30;
  const THIRTY_MINUTES_IN_MS = 1000 * 60 * 30;
  const expiresAt = new Date(Date.now() + THIRTY_DAYS_IN_MS).toISOString();
  const startsAt = new Date(Date.now() + THIRTY_MINUTES_IN_MS).toISOString();

  return {
    ...product,
    name: `E2E:Offer ${new Types.ObjectId().toString()}`,
    expiresAt,
    startsAt,
  };
}
