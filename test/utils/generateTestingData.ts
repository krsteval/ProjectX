import { SeasonEnum } from '../../src/v2/products/types';
import { Types } from 'mongoose';
import { GenderEnum } from '../../src/v2/products/types';
import { CreateProductDto } from '../../src/v2/products/products.dto';
import { CreateBrandDto } from '../../src/v2/brands/brands.dto';

export function generateBrandData(number: number = 1): CreateBrandDto {
  return {
    name: `E2E:Brand ${Math.floor(
      Date.now() / number + Math.random() * number * 1000,
    )}`,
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
    name: `E2E:Product ${Math.floor(Date.now() + Math.random() * 1000)}`,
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
