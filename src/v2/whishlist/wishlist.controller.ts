import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RoleEnum } from '../../roles/roles.enum';
import { Roles } from '../../roles/roles.decorator';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { WishlistService } from './wishlist.service';
import { CreateWishlistDto, FindAllWishlistDto } from './wishlist.dto';
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'wishlist', version: '2' })
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @ApiBody({ type: CreateWishlistDto })
  @Post()
  @Roles(RoleEnum.admin, RoleEnum.user)
  create(@Body() wishlist: CreateWishlistDto, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.wishlistService.create(wishlist, user.id);
  }

  @Delete(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  delete(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.wishlistService.delete({ id, userId: user.id });
  }

  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllWishlistDto, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;
    query.userId = user.id;
    return this.wishlistService.findAll({ ...query, role });
  }

  // @Get(':id')
  // @Roles(RoleEnum.admin, RoleEnum.user)
  // findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
  //   const user = request.user;
  //
  //   return this.wishlistService.findOne({ id, userId: user.id });
  // }
}
