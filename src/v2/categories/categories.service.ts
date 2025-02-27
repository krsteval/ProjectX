import { Injectable } from '@nestjs/common';
import { CATEGORIES } from './consts';
import { paginateArray } from '../../utils/paginate-array';

@Injectable()
export class CategoryService {
  constructor() {}

  findAll({
    page = 1,
    limit = 25,
    type,
  }: {
    page?: number;
    limit?: number;
    type?: 'category' | 'subcategory';
  }) {
    const results = Object.values(CATEGORIES)
      .filter(
        ({ parent }) =>
          !type || (type === 'category' ? parent === null : parent !== null),
      )
      .map(({ id, name, parent }) => ({
        id,
        name,
        parent,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const paginatedResults = paginateArray(results, page, limit);

    return {
      data: paginatedResults,
      total: results.length,
      page: page,
      limit: limit,
    };
  }

  findAllByNameOrId({
    search,
    page = 1,
    limit = 25,
    type,
  }: {
    search: string;
    page: number;
    limit: number;
    type?: 'category' | 'subcategory';
  }) {
    const lowerNameOrId = search.toLowerCase();

    // Filter categories whose name or id contains the search query and sort alphabetically
    const results = Object.values(CATEGORIES)
      .filter((category) => {
        return (
          (category.id.toLowerCase().includes(lowerNameOrId) ||
            category.name.toLowerCase().includes(lowerNameOrId)) &&
          (!type ||
            (type === 'category'
              ? category.parent === null
              : category.parent !== null))
        );
      })
      .map((category) => ({
        id: category.id,
        name: category.name,
        parent: category.parent,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const paginatedResults = paginateArray(results, page, limit);

    return {
      data: paginatedResults,
      total: results.length,
      page: page,
      limit: limit,
    };
  }
}
