import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Request,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { NullableType } from '../../utils/types/nullable.type';
import { AuthService } from '../auth.service';
import { ProductItem } from '../../products/domain/product-item.model';

@ApiTags('Profile')
@Controller({
  path: 'user',
  version: '1',
})
export class ProfileController {
  constructor(private readonly service: AuthService) {}

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @Get('bags')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  public bags(@Request() request): Promise<NullableType<ProductItem[]>> {
    return this.service.getUserBag(request.user);
  }
}
