import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { FavProductService } from './fav-product.service';
import { QueryProductDto } from './dto/query-fav-products.dto';
import {
  CreateFavProductDto,
  CreateFavProductId,
} from './dto/create-fav-product.dto';
import { InfinityPaginationProducts } from './dto/products.swagger.response';
import { NullableType } from '../utils/types/nullable.type';
import { FavProductItem } from './domain/fav-product-item.model';
import { AuthGuard } from '@nestjs/passport';

@ApiBearerAuth()
@ApiTags('FavProducts')
@Controller({
  path: 'fav-products',
  version: '1',
})
export class FavProductController {
  constructor(private readonly productService: FavProductService) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Post()
  @ApiBody({ type: CreateFavProductId })
  @ApiResponse({
    status: 201,
    description: 'Return product item.',
    type: CreateFavProductDto,
  })
  @HttpCode(HttpStatus.OK)
  create(
    @Request() request,
    @Body() createProfileDto: any,
  ): Promise<NullableType<FavProductItem>> {
    return this.productService.create(request.user.id, createProfileDto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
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
    @Request() request,
    @Query() query: QueryProductDto,
  ): Promise<InfinityPaginationResultType<FavProductItem>> {
    const page = query?.page ?? 1;
    let limit = query?.limit ?? 25;
    if (limit > 50) {
      limit = 50;
    }

    return infinityPagination(
      await this.productService.findAll({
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
    @Param('id') id: FavProductItem['id'],
  ): Promise<NullableType<FavProductItem>> {
    return this.productService.findOne({ id });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Request() request,
    @Param('id') id: string,
  ): Promise<NullableType<FavProductItem>> {
    return this.productService.update(request.user.id, id);
  }
}
