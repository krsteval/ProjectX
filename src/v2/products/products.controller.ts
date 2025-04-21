// TODO: Implement product controller

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  CreateProductDto,
  FindAllProductsDto,
  UpdateProductDto,
} from './products.dto';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { Roles } from '../../roles/roles.decorator';
import { RoleEnum } from '../../roles/roles.enum';
import { ProductsService } from './products.service';
import { Types } from 'mongoose';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { ApiBearerAuth, ApiBody, ApiParam, ApiQuery } from '@nestjs/swagger';

@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe({ transform: true }))
@UseInterceptors(JsonApiResponseInterceptor)
@Controller({ path: 'products', version: '2' })
export class ProductsController {
  constructor(private readonly productService: ProductsService) {}

  @ApiQuery({ type: FindAllProductsDto })
  @Get()
  async findAll(@Query() query: FindAllProductsDto) {
    return this.productService.findAll(query);
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    example: '67c87d4c6eee28ca61282e9a',
  })
  @Get(':id')
  async findOne(@Param('id') id: Types.ObjectId) {
    return this.productService.findById(id);
  }

  @ApiBody({ type: CreateProductDto })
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
