import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { plainToInstance, Transform, Type } from 'class-transformer';
import { ProductItem } from '../domain/product-item.model';
import { Brand } from '../../brands/domain/brand';

export class FilterProductsDto {
  @ApiPropertyOptional({ type: Brand })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Brand)
  brands?: Brand[] | null;

  @ApiProperty()
  @Type(() => String)
  @IsString()
  color?: string | null;

  @ApiProperty()
  @Type(() => String)
  @IsString()
  category?: string | null;

  @ApiProperty()
  @IsOptional()
  @Type(() => String)
  subCategory?: string | null;

  @ApiProperty()
  @Type(() => Date)
  createdAt?: Date | null;

  @ApiProperty()
  @Type(() => Boolean)
  @IsOptional()
  @IsBoolean()
  availableSizes?: boolean;

  @ApiProperty()
  @IsOptional()
  name?: string | null;
}

export class SortProductDto {
  @ApiProperty()
  @Type(() => String)
  @IsString()
  orderBy: keyof ProductItem;

  @ApiProperty()
  @IsString()
  order: string;
}

export class QueryProductDto {
  @ApiPropertyOptional()
  @Type(() => String)
  @IsString()
  @IsOptional()
  gender?: string;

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
  @Transform(({ value }) =>
    value ? plainToInstance(FilterProductsDto, JSON.parse(value)) : undefined,
  )
  @ValidateNested()
  @Type(() => FilterProductsDto)
  filters?: FilterProductsDto | null;

  @ApiPropertyOptional({ type: String })
  @IsOptional()
  // @Transform(({ value }) => {
  //   return value
  //     ? plainToInstance(SortProductDto, JSON.parse(value))
  //     : undefined;
  // })
  // @ValidateNested({ each: true })
  // @Type(() => SortProductDto)
  sort?: string | null;
}
