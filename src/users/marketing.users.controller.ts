import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { MarketingUser } from './domain/marketing-user';
import { CreateMarketingUserDto } from './dto/create-marketing-user.dto';

@ApiBearerAuth()
@ApiTags('MarketingUsers')
@Controller({
  path: 'marketing-users',
  version: '1',
})
export class MarketingUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBody({ type: CreateMarketingUserDto })
  createMarketingUser(@Body() createProfileDto: any): Promise<MarketingUser> {
    return this.usersService.createMarketingUser(createProfileDto);
  }

  @SerializeOptions({
    groups: ['admin'],
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(): Promise<MarketingUser[]> {
    return await this.usersService.findMarketingUsers();
  }
}
