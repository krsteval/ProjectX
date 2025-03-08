// TODO: Implement product controller

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
  UsePipes,
  Query,
  UseInterceptors,
  HttpCode,
  HttpStatus,
  Put,
} from '@nestjs/common';
import {
  CreateProductDto,
  FindAllProductsDto,
  UpdateProductDto,
} from './products.dto';
import { ValidationPipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { Roles } from '../../roles/roles.decorator';
import { RoleEnum } from '../../roles/roles.enum';
import { ProductsService } from './products.service';
import { Types } from 'mongoose';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@Controller({ path: 'products', version: '2' })
export class ProductsController {
  constructor(private readonly productService: ProductsService) {}

  @Get()
  async findAll(@Query() query: FindAllProductsDto) {
    return this.productService.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id') id: Types.ObjectId) {
    return this.productService.findById(id);
  }

  @Post()
  async create(@Body() product: CreateProductDto) {
    return this.productService.create(product);
  }

  @Put(':id')
  async update(
    @Param('id') id: Types.ObjectId,
    @Body() product: UpdateProductDto,
  ) {
    return this.productService.update(id, product);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: Types.ObjectId) {
    await this.productService.deleteById(id);
  }
}
