import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Request,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { NullableType } from '../../utils/types/nullable.type';
import { AuthService } from '../auth.service';
import { ProductItem } from '../../products/domain/product-item.model';
import { CreateProductBagDto } from '../dto/create-product-bag.dto';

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

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @Post('addBag')
  @ApiBody({ type: CreateProductBagDto })
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  public addBag(
    @Request() request,
    @Body() product: any,
  ): Promise<NullableType<ProductItem[]>> {
    return this.service.addBagItem(request.user, product);
  }

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @Patch('updateBag')
  @ApiBody({ type: CreateProductBagDto })
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  public updateBag(
    @Request() request,
    @Body() product: any,
  ): Promise<NullableType<ProductItem[]>> {
    return this.service.updateBagItem(request.user, product);
  }

  @ApiBearerAuth()
  @SerializeOptions({
    groups: ['me'],
  })
  @UseGuards(AuthGuard('jwt'))
  @Delete('bag/:itemIndex')
  @ApiParam({
    name: 'itemIndex',
    type: Number,
    required: true,
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  public removeBag(
    @Request() request,
    @Param('itemIndex') itemIndex: number,
  ): Promise<NullableType<ProductItem[]>> {
    return this.service.removeBagItem(request.user, itemIndex);
  }
}
