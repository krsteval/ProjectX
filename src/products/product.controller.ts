import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Request,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
import { NullableType } from '../utils/types/nullable.type';
import { CreatePaymentDto } from './dto/create-payment.dto';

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
    description: 'Return list of Product items paginated.',
    type: InfinityPaginationProducts,
  })
  async findAll(
    @Query() query: QueryProductDto,
  ): Promise<InfinityPaginationResultType<ProductItem>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 25;
    if (limit > 50) {
      limit = 50;
    }
    let sort: any = undefined;
    if (query?.sort && query?.sort.length > 0) {
      if (query?.sort === 'date') {
        sort = [
          {
            order: 'desc',
            orderBy: 'createdAt',
          },
        ];
      } else if (query?.sort === 'price_asc') {
        sort = [
          {
            order: 'asc',
            orderBy: 'priceInfo.finalPrice',
          },
        ];
      } else if (query?.sort === 'price_desc') {
        sort = [
          {
            order: 'desc',
            orderBy: 'priceInfo.finalPrice',
          },
        ];
      } else {
        sort = [
          {
            order: 'desc',
            orderBy: 'dateOfExpiration',
          },
        ];
      }
    }

    return infinityPagination(
      await this.productService.findAll({
        gender: query?.gender,
        filterOptions: query?.filters,
        sortOptions: sort,
        paginationOptions: {
          page,
          limit,
        },
      }),
      { page, limit },
    );
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Patch()
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        brands: {
          type: 'string',
          format: 'binary',
          example: '66c2f2ab8f4db790d26b916e, 12c2f2ab8f4db790d26b916e',
        },
        color: {
          type: 'string',
          format: 'binary',
          example: 'Red, Orange',
        },
        category: {
          type: 'string',
          format: 'binary',
          example: 'Footwear',
        },
      },
    },
  })
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: 200,
    description: 'Return list of Product items paginated.',
    type: InfinityPaginationProducts,
  })
  async findAllFilters(
    @Query() query: QueryProductDto,
    @Body() filters: any,
  ): Promise<InfinityPaginationResultType<ProductItem>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 25;
    if (limit > 50) {
      limit = 50;
    }
    let sort: any = undefined;
    if (query?.sort && query?.sort.length > 0) {
      if (query?.sort === 'date') {
        sort = [
          {
            order: 'desc',
            orderBy: 'createdAt',
          },
        ];
      } else if (query?.sort === 'price_asc') {
        sort = [
          {
            order: 'asc',
            orderBy: 'priceInfo.finalPrice',
          },
        ];
      } else if (query?.sort === 'price_desc') {
        sort = [
          {
            order: 'desc',
            orderBy: 'priceInfo.finalPrice',
          },
        ];
      } else {
        sort = [
          {
            order: 'desc',
            orderBy: 'dateOfExpiration',
          },
        ];
      }
    }
    // reassign
    query.filters = filters;
    return infinityPagination(
      await this.productService.findAll({
        gender: query?.gender,
        filterOptions: query?.filters,
        sortOptions: sort,
        paginationOptions: {
          page,
          limit,
        },
      }),
      { page, limit },
    );
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('/colors')
  @HttpCode(HttpStatus.OK)
  findAllProductColors(): string[] {
    return [
      'Black',
      'White',
      'Red',
      'Green',
      'Orange',
      'Yellow',
      'Brown',
      'Silver',
      'Gold',
      'Blue',
      'Grey',
      'Pink',
      'Purple',
      'Neutral',
    ];
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('/sizes')
  @HttpCode(HttpStatus.OK)
  findAllProductSizes(): any {
    return {
      shoes: {
        all: [
          '0',
          '0.5',
          '1',
          '1.5',
          '2',
          '2.5',
          '3',
          '3.5',
          '4',
          '4.5',
          '5',
          '5.5',
          '6',
          '6.5',
          '7',
          '7.5',
          '8',
          '8.5',
          '9',
          '9.5',
          '10',
          '10.5',
          '11',
          '11.5',
          '12',
          '12.5',
          '13',
          '13.5',
          '14',
          '14.5',
          '15',
          '16',
          '17',
          '18',
        ],
        menShoeSizes: [
          '6',
          '6.5',
          '7',
          '7.5',
          '8',
          '8.5',
          '9',
          '9.5',
          '10',
          '10.5',
          '11',
          '11.5',
          '12',
          '12.5',
          '13',
          '13.5',
          '14',
          '14.5',
          '15',
          '16',
          '17',
          '18',
        ],
        womenShoeSizes: [
          '4',
          '4.5',
          '5',
          '5.5',
          '6',
          '6.5',
          '7',
          '7.5',
          '8',
          '8.5',
          '9',
          '9.5',
          '10',
          '10.5',
          '11',
          '11.5',
          '12',
          '12.5',
          '13',
        ],
        kidShoeSizes: [
          '0',
          '0.5',
          '1',
          '1.5',
          '2',
          '2.5',
          '3',
          '3.5',
          '4',
          '4.5',
          '5',
          '5.5',
          '6',
          '6.5',
          '7',
          '7.5',
          '8',
          '8.5',
          '9',
          '9.5',
          '10',
        ],
      },
      clothing: {
        men: {
          tops: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL'],
          bottoms: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL'],
        },
        women: {
          tops: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'],
          bottoms: ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL'],
        },
        kids: {
          tops: [
            '2T',
            '3T',
            '4T',
            '5',
            '6',
            '6X',
            '7',
            '8',
            '10',
            '12',
            '14',
            '16',
          ],
          bottoms: [
            '2T',
            '3T',
            '4T',
            '5',
            '6',
            '7',
            '8',
            '10',
            '12',
            '14',
            '16',
          ],
        },
      },
    };
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @ApiQuery({ name: 'genderPreference', required: false, example: 'Male' })
  @Get('/categories')
  @HttpCode(HttpStatus.OK)
  async findAllProductCategories(
    @Query('genderPreference') genderPreference: string,
  ): Promise<any> {
    if (genderPreference && genderPreference.trim().length > 0) {
      return await this.productService.findAllProductCategories(
        genderPreference,
      );
    } else {
      return {
        Clothing: [
          'T-shirts',
          'Dress shirts',
          'Polos',
          'Jackets',
          'Hoodies',
          'Jeans',
          'Shorts',
        ],
        Footwear: ['Dress Shoes', 'Sneakers', 'Sandals', 'Heels', 'Flats'],
        Accessories: ['Hats', 'Belts'],
      };
    }
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('/sub-categories')
  @ApiResponse({
    status: 200,
    description: 'Return list of Product SubCategories.',
    type: [String],
  })
  @HttpCode(HttpStatus.OK)
  findAllProductSubCategories(): string[] {
    return [
      'T-shirts',
      'Dress shirts',
      'Polos',
      'Jackets',
      'Hoodies',
      'Jeans',
      'Shorts',
      'Dress Shoes',
      'Sneakers',
      'Sandals',
      'Heels',
      'Flats',
      'Hats',
      'Belts',
    ];
    // return await this.productService.findAllProductSubCategories();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  findOne(
    @Param('id') id: ProductItem['id'],
  ): Promise<NullableType<ProductItem>> {
    return this.productService.findOne({ id });
  }

  @SerializeOptions({
    groups: ['admin'],
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @ApiBody({ type: CreateProductDto })
  update(
    @Param('id') id: ProductItem['id'],
    @Body() updateProductDto: any,
  ): Promise<ProductItem | null> {
    return this.productService.update(id, updateProductDto);
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Post(':id/payment-sheet')
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @ApiBody({ type: CreatePaymentDto })
  @ApiResponse({
    status: 201,
    description: 'Create payment product.',
    type: Object,
  })
  @HttpCode(HttpStatus.CREATED)
  createPayment(
    @Param('id') id: ProductItem['id'],
    @Body() paymentData: any,
  ): Promise<any> {
    return this.productService.createPayment(id, paymentData);
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @UseGuards(AuthGuard('jwt'))
  @Post('payment-checkout')
  @ApiBody({ type: CreatePaymentDto })
  @ApiResponse({
    status: 201,
    description: 'Create payment checkout.',
    type: Object,
  })
  @HttpCode(HttpStatus.OK)
  createPaymentCheckout(
    @Request() request,
    @Body() paymentData: any,
  ): Promise<any> {
    return this.productService.createPaymentCheckout(
      request.user.id,
      paymentData,
    );
  }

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
