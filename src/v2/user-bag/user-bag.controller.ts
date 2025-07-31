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
import { AuthGuard } from '@nestjs/passport';
import { RoleEnum } from '../../roles/roles.enum';
import { Roles } from '../../roles/roles.decorator';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { UserBagService } from './user-bag.service';
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { CreateUserBagsDto, FindAllUserBagDto } from './user-bag.dto';

@ApiBearerAuth()
@Controller({ path: 'user-bag', version: '2' })
@UseGuards(AuthGuard('jwt'), RolesGuard)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
export class UserBagController {
  constructor(private readonly userBagService: UserBagService) {}

  @ApiBody({ type: CreateUserBagsDto })
  @Post()
  @Roles(RoleEnum.admin, RoleEnum.user)
  create(@Body() userBag: CreateUserBagsDto, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.userBagService.create(userBag, user.id);
  }

  @ApiBody({ type: CreateUserBagsDto })
  @Patch(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  update(
    @Param('id') id: string,
    @Body() userBag: CreateUserBagsDto,
    @Req() request: RequestWithUser,
  ) {
    const user = request.user;
    return this.userBagService.update(id, userBag, user.id);
  }

  @Delete(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  delete(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;
    return this.userBagService.delete({ id, userId: user.id });
  }

  @Get()
  @Roles(RoleEnum.admin, RoleEnum.user)
  findAll(@Query() query: FindAllUserBagDto, @Req() request: RequestWithUser) {
    const user = request.user;
    const role = user?.role?.id;
    query.userId = user.id;
    return this.userBagService.findAll({ ...query, role });
  }
}
