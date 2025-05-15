import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  SerializeOptions,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../roles/roles.guard';
import { RoleEnum } from '../roles/roles.enum';
import { Roles } from '../roles/roles.decorator';
import { BrandService } from './brand.service';
import { Brand } from './domain/brand';
import { NullableType } from '../utils/types/nullable.type';

@ApiBearerAuth()
@ApiTags('Brands')
@Controller({
  path: 'brands',
  version: '1',
})
export class BrandController {
  constructor(private readonly brandService: BrandService) {}

  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @SerializeOptions({
    groups: ['admin'],
  })
  @ApiBody({ type: Brand })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createBrandDto: any): Promise<Brand> {
    return this.brandService.create(createBrandDto);
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @Get('all')
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<NullableType<Brand[]>> {
    return await this.brandService.findAll();
  }

  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @ApiQuery({ name: 'genderPreference', required: false, example: 'Male' })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAllGenderPreference(
    @Query('genderPreference') genderPreference: string,
  ): Promise<NullableType<Brand[]>> {
    return await this.brandService.findAllGenderPreference(genderPreference);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @SerializeOptions({
    groups: ['user', 'admin'],
  })
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: Brand['id']): Promise<NullableType<Brand>> {
    return await this.brandService.findOne({ id });
  }

  // @SerializeOptions({
  //   groups: ['admin'],
  // })
  // @Get(':id')
  // @HttpCode(HttpStatus.OK)
  // @ApiParam({
  //   name: 'id',
  //   type: String,
  //   required: true,
  // })
  // findOne(@Param('id') id: ProductItem['id']): Promise<NullableType<ProductItem>> {
  //   return this.productService.findOne({ id });
  // }
  //
  // @SerializeOptions({
  //   groups: ['admin'],
  // })
  // @Patch(':id')
  // @HttpCode(HttpStatus.OK)
  // @ApiParam({
  //   name: 'id',
  //   type: String,
  //   required: true,
  // })
  // update(
  //   @Param('id') id: User['id'],
  //   @Body() updateProfileDto: UpdateUserDto,
  // ): Promise<User | null> {
  //   return this.usersService.update(id, updateProfileDto);
  // }

  @ApiBearerAuth()
  @Roles(RoleEnum.admin)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @SerializeOptions({
    groups: ['admin'],
  })
  @Delete(':id')
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: Brand['id']): Promise<void> {
    return this.brandService.softDelete(id);
  }
}
