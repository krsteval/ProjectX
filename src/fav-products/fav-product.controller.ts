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
import { FavProductService } from './fav-product.service';
import { QueryProductDto } from './dto/query-fav-products.dto';
import { CreateFavProductDto } from './dto/create-fav-product.dto';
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
  @ApiBody({ type: CreateFavProductDto })
  @ApiResponse({
    status: 201,
    description: 'Return product item.',
    type: CreateFavProductDto,
  })
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createProfileDto: any): Promise<FavProductItem> {
    return this.productService.create(createProfileDto);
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
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  update(
    @Param('id') id: FavProductItem['id'],
    @Body() updateProductDto: any,
  ): Promise<FavProductItem | null> {
    return this.productService.update(id, updateProductDto);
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
