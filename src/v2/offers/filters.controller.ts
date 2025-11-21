import {
  Controller,
  Get,
  Query,
  Request,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import {
  FindAllActiveOffersSearchDto,
  FindAllBrandsWithActiveOffersDto,
  FindAllCategoriesWithActiveOffersDto,
} from './filters.dto';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { Roles } from '../../roles/roles.decorator';
import { RoleEnum } from '../../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { WishlistService } from '../whishlist/wishlist.service';
import { FindAllWishlistDto } from '../whishlist/wishlist.dto';
import { ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { GroupPurchasesService } from '../group-purchases/group-purchases.service';
import { FindAllGroupPurchasesDto } from '../group-purchases/group-purchases.dto';
import { deliveryMethods } from './types';

@Controller({ path: 'offers/filters', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class FiltersController {
  constructor(
    private readonly offersService: OffersService,
    private readonly purchasesService: GroupPurchasesService,
    private readonly wishlistService: WishlistService,
  ) {}

  @Get('search')
  async findAllActiveOffersSearch(
    @Query() query: FindAllActiveOffersSearchDto,
  ) {
    return this.offersService.findAllSearch(query);
  }

  @Get('brands')
  async findAllBrandsWithActiveOffers(
    @Query() query: FindAllBrandsWithActiveOffersDto,
  ) {
    return this.offersService.findAllBrandsWithActiveOffers(query);
  }

  @Get('brandsProfile')
  async findAllBrands(@Query() query: FindAllBrandsWithActiveOffersDto) {
    return this.offersService.findAllBrands(query);
  }

  @Get('categories')
  async findAllCategoriesWithActiveOffers(
    @Query() query: FindAllCategoriesWithActiveOffersDto,
  ) {
    return this.offersService.findAllCategoriesWithActiveOffers(query);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(RoleEnum.admin, RoleEnum.user)
  @Get('wishlists')
  async findAllWishlists(
    @Request() request,
    @Query() query: FindAllWishlistDto,
  ) {
    return this.wishlistService.findAllByUserId({
      ...query,
      userId: request.user.id,
    });
  }

  @ApiQuery({ name: 'gender', required: false, example: 'male' })
  @Get('home')
  async findAllHome(@Request() request, @Query('gender') gender: string) {
    return this.offersService.findAllHome({
      userId: request.user?.id,
      gender: gender,
    });
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(RoleEnum.admin, RoleEnum.user)
  @Get('purchases')
  async findAllPurchases(
    @Request() request,
    @Query() query: FindAllGroupPurchasesDto,
  ) {
    query.userId = request.user.id;
    return this.purchasesService.findAll(query);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(RoleEnum.admin)
  @Get('adminWishlist')
  findWishlistAll(@Query() query: FindAllWishlistDto) {
    return this.wishlistService.findAll({ ...query, all: false });
  }

  @ApiQuery({ name: 'value', required: false, example: 250 })
  @Get('/deliveryMethods')
  getDeliveryMethods(@Query('value') value: number): any {
    // Map each enum value to an object with the required info.
    if (value && value > 0)
      return {
        data: deliveryMethods.filter((item) => item.minAmount <= value),
      };
    return {
      data: deliveryMethods,
    };
  }
}
