import {
  Controller,
  Get,
  Query,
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

@Controller({ path: 'offers/filters', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin, RoleEnum.user)
@UseInterceptors(JsonApiResponseInterceptor)
export class FiltersController {
  constructor(private readonly offersService: OffersService) {}

  @Get('brands')
  async findAllBrandsWithActiveOffers(
    @Query() query: FindAllBrandsWithActiveOffersDto,
  ) {
    return this.offersService.findAllBrandsWithActiveOffers(query);
  }

  @Get('categories')
  async findAllCategoriesWithActiveOffers(
    @Query() query: FindAllCategoriesWithActiveOffersDto,
  ) {
    return this.offersService.findAllCategoriesWithActiveOffers(query);
  }
}
