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
import { UserBagService } from './user-bag.service';
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import {
  CreateWishlistDto,
  FindAllWishlistDto,
} from '../whishlist/wishlist.dto';

@ApiBearerAuth()
@Controller({ path: 'user-bag', version: '2' })
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class UserBagController {
  constructor(private readonly userBagService: UserBagService) {}

  @ApiBody({ type: CreateWishlistDto })
  @Post()
  @Roles(RoleEnum.admin, RoleEnum.user)
  create(@Body() userBag: CreateWishlistDto, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.userBagService.create(userBag, user.id);
  }

  @Delete(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  delete(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.userBagService.delete({ id, userId: user.id });
  }

  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllWishlistDto, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;
    query.userId = user.id;
    return this.userBagService.findAll({ ...query, role });
  }
}
