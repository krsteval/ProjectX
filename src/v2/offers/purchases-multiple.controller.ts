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
      "shippingName": "iBorn",
      "shippingEmail": "krstemoskov@yahoo.com",
      "shippingAddress": "Kco Racin 3",
      "shippingCity": "A U",
      "shippingState": "Greece",
      "shippingCountry": "MKMK",
      "shippingZip": "a1s1d3",
      "shippingPhone": "+1 718 222 2222",
      "billingName": "Narkoman",
      "billingEmail": "krste@gmail.com",
      "billingAddress": "Nekade a u",
      "billingCity": "Bitola",
      "billingState": "MK",
      "billingCountry": "Macedonia",
      "billingZip": "2394",
      "purchaseOffers": [
        {
          "offerId": "68140b978f5fefcae3768a60",
          "size": "40"
        },
        {
          "offerId": "68140b978f5fefcae3768a60",
          "size": "41"
        },
        {
          "offerId": "681406b08f5fefcae3768a33",
          "size": "M"
        }
      ]
    }
   */

  @ApiBody({ type: CreateMultipleOfferPurchasesDto })
  @Post()
  @Roles(RoleEnum.user)
  async createMultiple(
    @Body() purchaseData: CreateMultipleOfferPurchasesDto,
    @Req() req: RequestWithUser,
  ) {
    return this.offerService.createPurchases({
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
