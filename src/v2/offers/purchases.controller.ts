import {
  Body,
  Controller,
  Param,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { CreateOfferPurchaseDto } from './offers.dto';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { OffersService } from './offers.service';
import { RoleEnum } from '../../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../../roles/roles.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'offers/:offerId/purchases', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class PurchasesController {
  constructor(private readonly offerService: OffersService) {}

  @Post()
  @Roles(RoleEnum.user)
  create(
    @Param('offerId') offerId: string,
    @Body() purchaseData: CreateOfferPurchaseDto,
    @Req() req: RequestWithUser,
  ) {
    return this.offerService.createPurchase({
      offerId,
      userId: req?.user?.id as string,
      userRole: req?.user?.role?.id as RoleEnum,
      ...purchaseData,
    });
  }
}
