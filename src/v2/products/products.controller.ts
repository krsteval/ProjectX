// TODO: Implement product controller

import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { CreateProductDto } from './products.dto';
import { ValidationPipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../../roles/roles.guard';
import { Roles } from '../../roles/roles.decorator';
import { RoleEnum } from '../../roles/roles.enum';
import { ProductsService } from './products.service';
import { Types } from 'mongoose';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe({ transform: true }))
@Controller({ path: 'products', version: '2' })
export class ProductController {
  constructor(private readonly productService: ProductsService) {}

  // @Get()
  // async findAll(@Query('name') name: string, @Query('page') page: number) {
  //   if (name) {
  //     return this.productService.findAllByName(name, page);
  //   }
  //   return this.productService.findAll(page, limit);
  // }

  // @Get(':id')
  // async findOne(@Param('id') id: string) {
  //   return this.productService.findById(id);
  // }

  @Post()
  async create(@Body() product: CreateProductDto) {
    return this.productService.create(product);
  }

  @Delete(':id')
  async delete(@Param('id') id: Types.ObjectId) {
    return await this.productService.deleteById(id);
  }
}
