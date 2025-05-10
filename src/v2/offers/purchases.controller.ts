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
import { ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'offers/:offerId/purchases', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class PurchasesController {
  constructor(private readonly offerService: OffersService) {}

  /*
  {
  "size": "M",
  "shippingName": "KM",
  "shippingEmail": "krstemoskov@gmail.com",
  "shippingAddress": "Kco Racin",
  "shippingCity": "Valandovo",
  "shippingState": "string",
  "shippingCountry": "string",
  "shippingZip": "string",
  "shippingPhone": "+1 718 222 2222",
  "billingName": "string",
  "billingEmail": "krste@gmail.com",
  "billingAddress": "string",
  "billingCity": "string",
  "billingState": "string",
  "billingCountry": "string",
  "billingZip": "string"
}
   */
  @ApiParam({
    name: 'offerId',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @ApiBody({ type: CreateOfferPurchaseDto })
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
  @Post('stripe/webhook')
  handleStripeWebhook(@Req() req) {
    const sig = req.headers['stripe-signature'];
    return this.offerService.handleStripeWebhook(req.rawBody, sig);
  }
}
