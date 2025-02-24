// create a controller for the brand service

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Query,
  UsePipes,
  ValidationPipe,
  HttpStatus,
  HttpCode,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { BrandService } from './brands.service';
import { CreateBrandDto } from './brands.dto';
import { RoleEnum } from '../../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';
import { Types } from 'mongoose';
import { Roles } from '../../roles/roles.decorator';
import { RolesGuard } from '../../roles/roles.guard';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe())
@Controller({ path: 'brands', version: '2' })
@UseInterceptors(JsonApiResponseInterceptor)
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createBrandDto: CreateBrandDto) {
    return this.brandService.create(createBrandDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('name') name?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const pageNum = page ? parseInt(page.toString(), 10) : 1;
    const limitNum = limit ? parseInt(limit.toString(), 10) : 25;

    if (name && name?.length > 0) {
      console.log('name', name);
      return await this.brandService.findAllByName({
        name,
        page: pageNum,
        limit: limitNum,
      });
    }

    return await this.brandService.findAll({ page: pageNum, limit: limitNum });
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: Types.ObjectId) {
    return await this.brandService.findById(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: Types.ObjectId) {
    return this.brandService.deleteById(id);
  }
}
