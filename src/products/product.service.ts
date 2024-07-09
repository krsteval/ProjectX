import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';

import { ProductRepository } from './infrastructure/persistence/product.repository';
import { IPaginationOptions } from '../utils/types/pagination-options';
import { FilterProductsDto, SortProductDto } from './dto/query-products.dto';
import { ProductItem } from './domain/product-item.model';
import { CreateProductDto } from './dto/create-product.dto';
import { FilesService } from '../files/files.service';
import { BrandRepository } from '../brands/infrastructure/persistence/brand.repository';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly brandRepository: BrandRepository,
    private readonly filesService: FilesService,
  ) {}

  findAll({
    gender,
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    gender?: string;
    filterOptions?: FilterProductsDto | null;
    sortOptions?: SortProductDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<ProductItem[]> {
    return this.productRepository.findManyWithPagination({
      gender,
      filterOptions,
      sortOptions,
      paginationOptions,
    });
  }

  async create(createProfileDto: CreateProductDto): Promise<ProductItem> {
    const clonedPayload = {
      ...createProfileDto,
    };

    // if (clonedPayload.email) {
    //   const userObject = await this.usersRepository.findOne({
    //     email: clonedPayload.email,
    //   });
    //   if (userObject) {
    //     throw new UnprocessableEntityException({
    //       status: HttpStatus.UNPROCESSABLE_ENTITY,
    //       errors: {
    //         email: 'Email already exist. Try with new one!',
    //       },
    //     });
    //   }
    // }

    if (clonedPayload.photo?.id) {
      const fileObject = await this.filesService.findOne({
        id: clonedPayload.photo.id,
      });
      if (!fileObject) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: {
            photo: 'Image does not exist!',
          },
        });
      }
      clonedPayload.photo = fileObject;
    }

    if (clonedPayload.brand?.id) {
      const roleObject = await this.brandRepository.findOne({
        id: clonedPayload.brand.id,
      });
      if (!roleObject) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: {
            role: 'Brand does not exist!',
          },
        });
      }
    }

    // if (clonedPayload.availableSizes?.scaleId) {
    //   const statusObject = Object.values(StatusEnum).includes(
    //     clonedPayload.availableSizes.scaleId
    //   );
    //   if (!statusObject) {
    //     throw new UnprocessableEntityException({
    //       status: HttpStatus.UNPROCESSABLE_ENTITY,
    //       errors: {
    //         status: 'Size does not exist!'
    //       }
    //     });
    //   }
    // }

    return this.productRepository.create(clonedPayload);
  }
}
