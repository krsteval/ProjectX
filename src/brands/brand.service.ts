import { Injectable } from '@nestjs/common';

import { BrandRepository } from './infrastructure/persistence/brand.repository';
import { Brand } from './domain/brand';
import { EntityCondition } from '../utils/types/entity-condition.type';
import { NullableType } from '../utils/types/nullable.type';

@Injectable()
export class BrandService {
  constructor(private readonly fileRepository: BrandRepository) {}

  async create(brand: Brand): Promise<Brand> {
    return this.fileRepository.create(brand);
  }

  findOne(fields: EntityCondition<Brand>): Promise<NullableType<Brand>> {
    return this.fileRepository.findOne(fields);
  }
  findAll(): Promise<NullableType<Brand[]>> {
    return this.fileRepository.findAll();
  }
}
