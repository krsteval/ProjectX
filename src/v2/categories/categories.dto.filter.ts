import { FindAllDto } from '../core/core.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CategoriesDtoFilter extends FindAllDto {
  @ApiPropertyOptional({
    example: 'category or subcategory',
  })
  @IsNotEmpty()
  @IsString()
  type?: string;
}
