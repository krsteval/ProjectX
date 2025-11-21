import {
  Controller,
  Get,
  Query,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CategoryService } from './categories.service';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { Roles } from '../../roles/roles.decorator';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { RoleEnum } from '../../roles/roles.enum';
import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CategoriesDtoFilter } from './categories.dto.filter';

@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe())
@UseInterceptors(JsonApiResponseInterceptor)
@Controller({ path: 'categories', version: '2' })
export class CategoriesController {
  constructor(private readonly categoryService: CategoryService) {}

  @ApiQuery({ type: CategoriesDtoFilter })
  @Get()
  findAll(
    @Query()
    query: {
      search?: string;
      page?: number;
      limit?: number;
      type?: string; // 'category' or 'subcategory'
    },
  ) {
    const page = Number(query.page) ?? 1;
    const limit = Number(query.limit) ?? 25;
    const type = ['category', 'subcategory'].includes(String(query?.type))
      ? (query.type as 'category' | 'subcategory')
      : undefined;

    // If search is provided, return categories by name or id
    if (query.search && query.search.length > 0) {
      return this.categoryService.findAllByNameOrId({
        search: query.search,
        page,
        limit,
        type,
      });
    }

    // If no search is provided, return all categories
    return this.categoryService.findAll({
      page,
      limit,
      type,
    });
  }
}
