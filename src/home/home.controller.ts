import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  SerializeOptions,
} from '@nestjs/common';
import { ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { HomeService } from './home.service';
import { ProductService } from '../products/product.service';
import { BrandService } from '../brands/brand.service';
import { HomeResponse } from './model/home.response.model';
import { ProductItem } from '../products/domain/product-item.model';
import { itemCategoriesList } from '../utils/document-entity-helper';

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
  @Get('/v1/home/:gender')
  @ApiResponse({
    type: HomeResponse,
    status: HttpStatus.OK,
  })
  @ApiParam({
    name: 'gender',
    type: String,
    required: true,
    example: 'Male/Female/Unisex',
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

    const lastSizeLeft: ProductItem[] = [];
    const lastSizeLeftTmp = await this.productService.findAll({
      gender: gender,
      filterOptions: {
        availableSizes: true,
      },
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });
    for (let i = 0; i < lastSizeLeftTmp.length; i++) {
      if (
        lastSizeLeftTmp[i].availableSizes &&
        lastSizeLeftTmp[i].availableSizes.length == 1
      ) {
        lastSizeLeft.push(lastSizeLeftTmp[i]);
      }
    }

    const arrivingSoon = await this.productService.findAll({
      gender: gender,
      filterOptions: {
        createdAt: new Date(),
      },
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });
    const itemsForYou: ProductItem[] = [];
    const productsForYou = await this.productService.findAll({
      gender: gender,
      filterOptions: undefined,
      sortOptions: sort,
      paginationOptions: {
        page,
        limit: 100,
      },
    });
    for (let i = 0; i < productsForYou.length; i++) {
      itemsForYou.push(
        productsForYou[Math.floor(Math.random() * productsForYou.length)],
      );
    }

    return {
      products,
      brands,
      lastSizeLeft,
      arrivingSoon,
      sellingFast: products[Math.floor(Math.random() * products.length)],
      itemsForYou,
    };
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('/v1/home/:gender/search/:value')
  @ApiResponse({
    type: HomeResponse,
    status: HttpStatus.OK,
  })
  @ApiParam({
    name: 'gender',
    type: String,
    required: true,
    example: 'Male/Female/Unisex',
  })
  @ApiParam({
    name: 'value',
    type: String,
    required: true,
    example: 'Something',
  })
  @HttpCode(HttpStatus.OK)
  async homeSearch(
    @Param('gender') gender: string,
    @Param('value') value: string,
  ) {
    const sort: any = [
      {
        order: 'desc',
        orderBy: 'id',
      },
    ];
    const page = 1;
    const limit = 150;
    const products = await this.productService.findAll({
      gender: gender,
      filterOptions: {
        name: value,
      },
      sortOptions: sort,
      paginationOptions: {
        page,
        limit,
      },
    });
    const productBrands = [...new Set(products.map((i) => i.brand))];
    const productCategories = [
      ...new Set(products.map((i) => i.masterCategory)),
    ];
    const brands = await this.brandService.findAllGenderPreferenceByName(
      value,
      gender,
    );

    const filterCaseInsensitive = (arr, query) => {
      return arr.filter(
        (item) => item.toLowerCase().indexOf(query.toLowerCase()) !== -1,
      );
    };
    const categories = filterCaseInsensitive(itemCategoriesList, value);
    return {
      products,
      brands,
      productBrands,
      categories,
      productCategories,
    };
  }
}
