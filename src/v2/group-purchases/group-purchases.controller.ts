import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import {
  FindAllGroupPurchasesDto,
  UpdateGroupPurchaseOfferDto,
} from './group-purchases.dto';
import { GroupPurchasesService } from './group-purchases.service';
import { ValidationPipe } from '@nestjs/common';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { Roles } from '../../roles/roles.decorator';
import { RoleEnum } from '../../roles/roles.enum';
import { RequestWithUser } from '../../roles/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'group-purchases', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class GroupPurchasesController {
  constructor(private readonly groupPurchaseService: GroupPurchasesService) {}

  @Put(':id')
  @Roles(RoleEnum.admin)
  update(@Param('id') id: string, @Body() body: UpdateGroupPurchaseOfferDto) {
    return this.groupPurchaseService.update(id, body);
  }

  @Get()
  @Roles(RoleEnum.admin)
  findAll(@Query() query: FindAllGroupPurchasesDto) {
    return this.groupPurchaseService.findAll(query);
  }

  @Get(':id')
  @Roles(RoleEnum.admin, RoleEnum.user)
  findOne(@Param('id') id: string, @Req() request: RequestWithUser) {
    const user = request.user;

    return this.groupPurchaseService.findOne({
      id,
      role: user.role.id,
      userId: user.id,
    });
  }
}
