import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { InfinityPaginationResultType } from '../utils/types/infinity-pagination-result.type';
import { RolesGuard } from '../roles/roles.guard';
import { infinityPagination } from '../utils/infinity-pagination';
import { ProductService } from './product.service';
import { ProductItem } from './domain/product-item.model';
import { QueryProductDto } from './dto/query-products.dto';
import { RoleEnum } from '../roles/roles.enum';
import { Roles } from '../roles/roles.decorator';
import { CreateProductDto } from './dto/create-product.dto';
import { InfinityPaginationProducts } from './dto/products.swagger.response';

@ApiBearerAuth()
@ApiTags('Products')
@Controller({
  path: 'products',
  version: '1',
})
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @SerializeOptions({
    groups: ['admin'],
  })
  @Post()
  @ApiBody({ type: CreateProductDto })
  @ApiResponse({
    status: 201,
    description: 'Return product item.',
    type: CreateProductDto,
  })
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createProfileDto: any): Promise<ProductItem> {
    return this.productService.create(createProfileDto);
  }

  // @ApiBearerAuth()
  // @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: 200,
    description: 'Return list of Product items.',
    type: InfinityPaginationProducts,
  })
  async findAll(
    @Query() query: QueryProductDto,
  ): Promise<InfinityPaginationResultType<ProductItem>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 10;
    if (limit > 50) {
      limit = 50;
    }

    return infinityPagination(
      await this.productService.findAll({
        gender: query?.gender,
        filterOptions: query?.filters,
        sortOptions: query?.sort,
        paginationOptions: {
          page,
          limit,
        },
      }),
      { page, limit },
    );
  }

  // @SerializeOptions({
  //   groups: ['admin'],
  // })
  // @Get(':id')
  // @HttpCode(HttpStatus.OK)
  // @ApiParam({
  //   name: 'id',
  //   type: String,
  //   required: true,
  // })
  // findOne(@Param('id') id: ProductItem['id']): Promise<NullableType<ProductItem>> {
  //   return this.productService.findOne({ id });
  // }
  //
  // @SerializeOptions({
  //   groups: ['admin'],
  // })
  // @Patch(':id')
  // @HttpCode(HttpStatus.OK)
  // @ApiParam({
  //   name: 'id',
  //   type: String,
  //   required: true,
  // })
  // update(
  //   @Param('id') id: User['id'],
  //   @Body() updateProfileDto: UpdateUserDto,
  // ): Promise<User | null> {
  //   return this.usersService.update(id, updateProfileDto);
  // }
  //
  // @Delete(':id')
  // @ApiParam({
  //   name: 'id',
  //   type: String,
  //   required: true,
  // })
  // @HttpCode(HttpStatus.NO_CONTENT)
  // remove(@Param('id') id: User['id']): Promise<void> {
  //   return this.usersService.softDelete(id);
  // }
}
