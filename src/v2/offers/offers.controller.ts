import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UsePipes,
  UseGuards,
  UseInterceptors,
  Req,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import { CreateOfferDto, FindAllOffersDto } from './offers.dto';
import { ValidationPipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RoleEnum } from '../../roles/roles.enum';
import { Roles } from '../../roles/roles.decorator';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { OfferStatusEnum } from './types';

@Controller({ path: 'offers', version: '2' })
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @Post()
  @Roles(RoleEnum.admin)
  create(@Body() offer: CreateOfferDto) {
    return this.offersService.create(offer);
  }

  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllOffersDto, @Req() request: RequestWithUser) {
    // User roles can only see active offers
    const user = request.user;
    if (user?.role?.id === RoleEnum.user) {
      query.status = OfferStatusEnum.ACTIVE;
    }

    return this.offersService.findAll(query);
  }

  @Get(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    // User roles can only see active offers
    const user = request.user;
    if (user?.role?.id === RoleEnum.user) {
      return this.offersService.findOne({ id, status: OfferStatusEnum.ACTIVE });
    }

    return this.offersService.findById(id);
  }
}
