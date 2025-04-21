import {
  Body,
  Controller,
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
import { CreateOfferDto, FindAllOffersDto, UpdateOfferDto } from './offers.dto';
import { AuthGuard } from '@nestjs/passport';
import { RoleEnum } from '../../roles/roles.enum';
import { Roles } from '../../roles/roles.decorator';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { ApiBearerAuth, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'offers', version: '2' })
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class OffersController {
  constructor(private readonly offersService: OffersService) {}

  @ApiBody({ type: CreateOfferDto })
  @Post()
  @Roles(RoleEnum.admin)
  create(@Body() offer: CreateOfferDto) {
    return this.offersService.create(offer);
  }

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

  @ApiQuery({ type: FindAllOffersDto })
  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllOffersDto, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;

    return this.offersService.findAll({ ...query, role });
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @Get(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;

    return this.offersService.findOne({ id, role: role as RoleEnum });
  }
}
