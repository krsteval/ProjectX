import { EntityCondition } from '../../../utils/types/entity-condition.type';
import { NullableType } from '../../../utils/types/nullable.type';
import { Brand } from '../../domain/brand';

export abstract class BrandRepository {
  abstract create(data: Omit<Brand, 'id'>): Promise<Brand>;

  abstract findOne(
    fields: EntityCondition<Brand>,
  ): Promise<NullableType<Brand>>;

  abstract findAll(): Promise<NullableType<Brand[]>>;
  abstract findAllGenderPreference(
    genderPreference: Brand['genderPreference'],
  ): Promise<NullableType<Brand[]>>;
  abstract findAllGenderPreferenceByName(
    name: Brand['name'],
    genderPreference: Brand['genderPreference'],
  ): Promise<NullableType<Brand[]>>;
  abstract findAllHome(): Promise<NullableType<Brand[]>>;

  abstract softDelete(id: Brand['id']): Promise<void>;
}
