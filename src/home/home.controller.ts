import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  SerializeOptions,
} from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { HomeService } from './home.service';
import { ProductService } from '../products/product.service';
import { BrandService } from '../brands/brand.service';
import { HomeResponse } from './model/home.response.model';

@ApiTags('Home')
@Controller()
export class HomeController {
  constructor(
    private service: HomeService,
    private readonly productService: ProductService,
    private readonly brandService: BrandService,
  ) {}

  @Get()
  appInfo() {
    return this.service.appInfo();
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('/v1/home')
  @ApiResponse({
    type: HomeResponse,
    status: HttpStatus.OK,
  })
  @Patch(':gender')
  @ApiParam({
    name: 'gender',
    type: String,
    required: true,
  })
  @HttpCode(HttpStatus.OK)
  async topRecentItems(@Param('gender') gender: string) {
    const sort: any = [
      {
        order: 'desc',
        orderBy: 'id',
      },
    ];
    const page = 1;
    const limit = 5;
    const products = await this.productService.findAll({
      gender: gender,
      filterOptions: undefined,
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });

    const brands = await this.brandService.findAllHome();

    const lastSizeLeft = await this.productService.findAll({
      gender: undefined,
      filterOptions: undefined,
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });

    const arrivingSoon = await this.productService.findAll({
      gender: undefined,
      filterOptions: undefined,
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });

    return { products, brands, lastSizeLeft, arrivingSoon };
  }
}
