import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChannelDto {
  @ApiProperty({ example: 'thexo0001' })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(256)
  channelId: string;

  @ApiProperty({ example: 'Bla bla, Type: request' })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  description?: string;

  @ApiProperty({ default: '', example: 'https://t.me/+0n6uHW9fWag5NGVk' })
  @IsOptional()
  @IsString()
  @MaxLength(1024)
  inviteLink: string;

  @ApiProperty({ default: true, example: true })
  @IsOptional()
  @IsBoolean()
  isActive: boolean;
}
