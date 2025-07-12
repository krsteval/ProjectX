import { SeasonEnum } from '../../src/v2/products/types';
import { Types } from 'mongoose';
import { GenderEnum } from '../../src/v2/products/types';
import { CreateProductDto } from '../../src/v2/products/products.dto';
import { CreateBrandDto } from '../../src/v2/brands/brands.dto';
import {
  CreateOfferDto,
  CreateOfferPurchaseDto,
} from '../../src/v2/offers/offers.dto';
import { CreateGroupPurchaseDto } from '../../src/v2/group-purchases/group-purchases.dto';

export function generateCreateBrandDto(): CreateBrandDto {
  return {
    name: `E2E:Brand ${new Types.ObjectId().toString()}`,
    description: 'Test Description',
    logoUrl: 'https://via.placeholder.com/150',
  };
}

export function generateCreateProductDto({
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

export function generateCreateOfferDto({
  brandId,
  categoryId,
  startsAt,
  expiresAt,
}: {
  brandId: Types.ObjectId;
  categoryId: string;
  startsAt?: Date;
  expiresAt?: Date;
}): CreateOfferDto {
  const product = generateCreateProductDto({
    brandId,
    categoryId,
  });

  const THIRTY_DAYS_IN_MS = 1000 * 60 * 60 * 24 * 30;
  const THIRTY_MINUTES_IN_MS = 1000 * 60 * 30;

  const availableSizes = product.sizes.reduce((acc, size) => {
    acc[size] = 1;
    return acc;
  }, {});

  return {
    ...product,
    name: `E2E:Offer ${new Types.ObjectId().toString()}`,
    expiresAt:
      expiresAt?.toISOString() ||
      new Date(Date.now() + THIRTY_DAYS_IN_MS).toISOString(),
    startsAt:
      startsAt?.toISOString() ||
      new Date(Date.now() + THIRTY_MINUTES_IN_MS).toISOString(),
    availableSizes,
    referenceNumber: '1234567890',
  };
}

export function generateOfferPurchaseDto(): CreateOfferPurchaseDto {
  return {
    size: 'M',
    shippingName: 'John Doe',
    shippingEmail: 'john.doe@example.com',
    shippingAddress: '123 Main St',
    shippingCity: 'Anytown',
    shippingState: 'CA',
    shippingCountry: 'USA',
    shippingZip: '12345',
    shippingPhone: '+12345678901',
    billingName: 'John Doe',
    billingEmail: 'john.doe@example.com',
    billingAddress: '123 Main St',
    billingCity: 'Anytown',
    billingState: 'CA',
    billingCountry: 'USA',
    billingZip: '12345',
  };
}

export function generateCreateGroupPurchaseDto({
  offerId,
  userId,
}: {
  offerId: Types.ObjectId;
  userId: Types.ObjectId;
}): CreateGroupPurchaseDto {
  return {
    ...generateOfferPurchaseDto(),
    offerId: offerId.toString(),
    userId: userId.toString(),
    price: 100,
  };
}
