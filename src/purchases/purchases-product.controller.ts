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
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { InfinityPaginationResultType } from '../utils/types/infinity-pagination-result.type';
import { infinityPagination } from '../utils/infinity-pagination';
import { PurchasesProductService } from './purchases-product.service';
import { QueryProductDto } from './dto/query-purchases-products.dto';
import { CreatePurchasesProductDto } from './dto/create-purchases-product.dto';
import { InfinityPaginationProducts } from './dto/purchases.products.swagger.response';
import { NullableType } from '../utils/types/nullable.type';
import { PurchasesProductItem } from './domain/purchases-product-item.model';
import { AuthGuard } from '@nestjs/passport';

@ApiBearerAuth()
@ApiTags('PurchasesProducts')
@Controller({
  path: 'purchases-products',
  version: '1',
})
export class PurchasesProductController {
  constructor(
    private readonly purchasesProductService: PurchasesProductService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Post()
  @ApiBody({ type: CreatePurchasesProductDto })
  @ApiResponse({
    status: 201,
    description: 'Return purchases product item.',
    type: CreatePurchasesProductDto,
  })
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createProfileDto: any): Promise<PurchasesProductItem> {
    return this.purchasesProductService.create(createProfileDto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin', 'me'],
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: 200,
    description: 'Return list of Purchases Product items.',
    type: InfinityPaginationProducts,
  })
  async findAll(
    @Request() request,
    @Query() query: QueryProductDto,
  ): Promise<InfinityPaginationResultType<PurchasesProductItem>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 25;
    if (limit > 50) {
      limit = 50;
    }
    // get user id from token
    return infinityPagination(
      await this.purchasesProductService.findAll({
        sortOptions: query?.sort,
        paginationOptions: {
          page,
          limit,
        },
        userId: request.user.id,
      }),
      { page, limit },
    );
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin', 'me'],
  })
  @Get('findAllBoughtByUsers')
  @HttpCode(HttpStatus.OK)
  @ApiResponse({
    status: 200,
    description: 'Return list of users who Purchases Products.',
    type: InfinityPaginationProducts,
  })
  async findAllBoughtByUsers(): Promise<any> {
    return await this.purchasesProductService.findAllCounts();
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  findOne(
    @Param('id') id: PurchasesProductItem['id'],
  ): Promise<NullableType<PurchasesProductItem>> {
    return this.purchasesProductService.findOne({ id });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  update(
    @Param('id') id: PurchasesProductItem['id'],
    @Body() updateProductDto: any,
  ): Promise<PurchasesProductItem | null> {
    return this.purchasesProductService.update(id, updateProductDto);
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
