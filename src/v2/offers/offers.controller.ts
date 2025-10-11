import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { OffersService } from './offers.service';
import {
  CreateOfferDto,
  FindAllOffersDto,
  FindAllOffersDtoSearch,
  FindAllOffersDtoSearchParams,
  UpdateOfferDto,
} from './offers.dto';
import { AuthGuard } from '@nestjs/passport';
import { RoleEnum } from '../../roles/roles.enum';
import { Roles } from '../../roles/roles.decorator';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';
import { Types } from 'mongoose';

@Controller({ path: 'offers', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @ApiBody({ type: CreateOfferDto })
  @Post()
  @Roles(RoleEnum.admin)
  create(@Body() offer: CreateOfferDto) {
    return this.offersService.create(offer);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @ApiBody({ type: UpdateOfferDto })
  @Patch(':id')
  @Roles(RoleEnum.admin)
  update(@Param('id') id: string, @Body() updates: UpdateOfferDto) {
    return this.offersService.update(id, updates);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllOffersDto, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;

    return this.offersService.findAll({ ...query, role });
  }

  @Post('/searchAll')
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAllFiltered(
    @Query() query: FindAllOffersDtoSearch,
    @Body() body: FindAllOffersDtoSearchParams,
  ) {
    return this.offersService.findSearchWithAll({ ...body, ...query });
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @Get(':id')
  findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;

    return this.offersService.findOne({ id, role: role as RoleEnum });
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @Delete(':id')
  deleteOne(@Param('id') id: Types.ObjectId) {
    return this.offersService.deleteById(id);
  }
}
