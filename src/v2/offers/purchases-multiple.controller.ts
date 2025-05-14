import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { CreateMultipleOfferPurchasesDto } from './offers.dto';
import { RequestWithUser, RolesGuard } from '../../roles/roles.guard';
import { OffersService } from './offers.service';
import { RoleEnum } from '../../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../../roles/roles.decorator';
import { ApiBearerAuth, ApiBody } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller({ path: 'multiple/offers/purchases', version: '2' })
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class PurchasesMultipleController {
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

  @ApiBody({ type: CreateMultipleOfferPurchasesDto })
  @Post()
  @Roles(RoleEnum.user)
  async createMultiple(
    @Body() purchaseData: CreateMultipleOfferPurchasesDto,
    @Req() req: RequestWithUser,
  ) {
    const purchases: any = [];
    for (let i = 0; i < purchaseData.offerIds.length; i++) {
      const itemPurchase = await this.offerService.createPurchase({
        offerId: purchaseData.offerIds[i],
        userId: req?.user?.id as string,
        userRole: req?.user?.role?.id as RoleEnum,
        ...purchaseData,
      });
      purchases.push(itemPurchase.data);
    }
    return purchases;
  }

  @Post('stripe/webhook')
  handleStripeWebhook(@Req() req) {
    const sig = req.headers['stripe-signature'];
    return this.offerService.handleStripeWebhook(req.rawBody, sig);
  }
}
