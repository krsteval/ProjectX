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
  UseInterceptors,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ChannelsService } from './channels.service';
import { Types } from 'mongoose';
import { JsonApiResponseInterceptor } from '../../utils/json-api-response.interceptor';
import { ApiBody, ApiParam, ApiTags } from '@nestjs/swagger';
import { ChannelDto } from './channels.dto';
import { FindAllChannelsDto } from './find-all-channels.dto';

@ApiTags('Channels')
@UsePipes(new ValidationPipe())
@Controller({ path: 'channels', version: '1' })
@UseInterceptors(JsonApiResponseInterceptor)
export class ChannelsController {
  constructor(private readonly channelsService: ChannelsService) {}

  @ApiBody({ type: ChannelDto })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() createBrandDto: ChannelDto) {
    return this.channelsService.create(createBrandDto);
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @ApiBody({ type: ChannelDto })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: Types.ObjectId,
    @Body() createBrandDto: ChannelDto,
  ) {
    return await this.channelsService.updateById(id, createBrandDto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(@Query() query: FindAllChannelsDto) {
    return await this.channelsService.findAll({
      search: query.search,
      page: query.page,
      limit: query.limit,
      all: query.all,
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
    return await this.channelsService.findById(id);
  }

  @ApiParam({
    name: 'id',
    type: String,
    required: true,
  })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: Types.ObjectId) {
    return this.channelsService.deleteById(id);
  }
}
