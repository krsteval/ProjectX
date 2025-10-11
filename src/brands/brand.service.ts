import { Injectable } from '@nestjs/common';

import { BrandRepository } from './infrastructure/persistence/brand.repository';
import { Brand } from './domain/brand';
import { EntityCondition } from '../utils/types/entity-condition.type';
import { NullableType } from '../utils/types/nullable.type';

@Injectable()
export class BrandService {
  constructor(private readonly brandRepository: BrandRepository) {}

  async create(brand: Brand): Promise<Brand> {
    return this.brandRepository.create(brand);
  }

  findOne(fields: EntityCondition<Brand>): Promise<NullableType<Brand>> {
    return this.brandRepository.findOne(fields);
  }

  findAll(): Promise<NullableType<Brand[]>> {
    return this.brandRepository.findAll();
  }

  findAllGenderPreference(
    genderPreference?: string,
  ): Promise<NullableType<Brand[]>> {
    if (
      genderPreference?.toLowerCase() === 'male' ||
      genderPreference?.toLowerCase() === 'female' ||
      genderPreference?.toLowerCase() === 'unisex'
    ) {
      return this.brandRepository.findAllGenderPreference(genderPreference);
    }
    return this.brandRepository.findAll();
  }

  findAllGenderPreferenceByName(
    name: string,
    genderPreference?: string,
  ): Promise<NullableType<Brand[]>> {
    if (
      genderPreference === 'Male' ||
      genderPreference === 'Female'
      // || genderPreference === 'Unisex' // this is all
    ) {
      return this.brandRepository.findAllGenderPreferenceByName(
        name,
        genderPreference,
      );
    }
    return this.brandRepository.findAll();
  }

  findAllHome(): Promise<NullableType<Brand[]>> {
    return this.brandRepository.findAllHome();
  }

  async softDelete(id: Brand['id']): Promise<void> {
    await this.brandRepository.softDelete(id);
  }
}
