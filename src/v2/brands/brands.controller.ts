// create a controller for the brand service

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
  Query,
  UseGuards,
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { BrandsService } from './brands.service';
import { CreateBrandDto, FindAllBrandsDto } from './brands.dto';
import { RoleEnum } from '../../roles/roles.enum';
import { AuthGuard } from '@nestjs/passport';
import { Types } from 'mongoose';
import { Roles } from '../../roles/roles.decorator';
import { RolesGuard } from '../../roles/roles.guard';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { ApiBearerAuth, ApiBody, ApiParam } from '@nestjs/swagger';

@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(RoleEnum.admin)
@UsePipes(new ValidationPipe())
@Controller({ path: 'brands', version: '2' })
@UseInterceptors(JsonApiResponseInterceptor)
export class BrandsController {
  constructor(private readonly brandService: BrandsService) {}

  @ApiBody({ type: CreateBrandDto })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createBrandDto: CreateBrandDto) {
    return this.brandService.create(createBrandDto);
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @ApiBody({ type: CreateBrandDto })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: Types.ObjectId,
    @Body() createBrandDto: CreateBrandDto,
  ) {
    return this.brandService.updateById(id, createBrandDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(@Query() query: FindAllBrandsDto) {
    return await this.brandService.findAll({
      search: query.search,
      page: query.page,
      limit: query.limit,
    });
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: Types.ObjectId) {
    return await this.brandService.findById(id);
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: Types.ObjectId) {
    return this.brandService.deleteById(id);
  }
}
