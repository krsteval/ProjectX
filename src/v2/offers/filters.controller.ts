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

@ApiBearerAuth()
@Controller({ path: 'offers/filters', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin, RoleEnum.user)
@UseInterceptors(JsonApiResponseInterceptor)
export class FiltersController {
  constructor(
    private readonly offersService: OffersService,
    private readonly wishlistService: WishlistService,
  ) {}

  @ApiQuery({ type: FindAllBrandsWithActiveOffersDto })
  @Get('brands')
  async findAllBrandsWithActiveOffers(
    @Query() query: FindAllBrandsWithActiveOffersDto,
  ) {
    return this.offersService.findAllBrandsWithActiveOffers(query);
  }

  @ApiQuery({ type: FindAllCategoriesWithActiveOffersDto })
  @Get('categories')
  async findAllCategoriesWithActiveOffers(
    @Query() query: FindAllCategoriesWithActiveOffersDto,
  ) {
    return this.offersService.findAllCategoriesWithActiveOffers(query);
  }

  @ApiQuery({ type: FindAllWishlistDto })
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

  @Get('home')
  async findAllHome(@Request() request) {
    return this.offersService.findAllHome({
      userId: request.user.id,
    });
  }
}
