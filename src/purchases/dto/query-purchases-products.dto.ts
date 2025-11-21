import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Transform, Type, plainToInstance } from 'class-transformer';
import { ProductItem } from '../../products/domain/product-item.model';

export class SortPurchasesProductDto {
  @ApiProperty()
  @Type(() => String)
  @IsString()
  orderBy: keyof ProductItem;

  @ApiProperty()
  @IsString()
  order: string;

  @ApiProperty()
  @IsString()
  userId: string;
}

export class QueryProductDto {
  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 1))
  @IsNumber()
  @IsOptional()
  page?: number;

  @ApiPropertyOptional()
  @Transform(({ value }) => (value ? Number(value) : 10))
  @IsNumber()
  @IsOptional()
  limit?: number;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  @Transform(({ value }) => {
    return value
      ? plainToInstance(SortPurchasesProductDto, JSON.parse(value))
      : undefined;
  })
  @ValidateNested({ each: true })
  @Type(() => SortPurchasesProductDto)
  sort?: SortPurchasesProductDto[] | null;
}
