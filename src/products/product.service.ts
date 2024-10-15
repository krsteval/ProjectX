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
import { NullableType } from '../utils/types/nullable.type';
import { EntityCondition } from '../utils/types/entity-condition.type';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly brandRepository: BrandRepository,
    private readonly filesService: FilesService,
  ) {}

  async findAll({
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
    const products = await this.productRepository.findManyWithPagination({
      gender,
      filterOptions,
      sortOptions,
      paginationOptions,
    });
    const lastSizeLeft: ProductItem[] = [];
    if (filterOptions?.availableSizes) {
      for (let i = 0; i < products.length; i++) {
        if (
          products[i].availableSizes &&
          products[i].availableSizes.length == 1
        ) {
          lastSizeLeft.push(products[i]);
        }
      }
      return lastSizeLeft;
    }

    return products;
  }

  findOne(
    fields: EntityCondition<ProductItem>,
  ): Promise<NullableType<ProductItem>> {
    return this.productRepository.findOne(fields);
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
    //       message: 'Email already exist. Try with new one!',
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
          message: 'Image does not exist!',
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
          message: 'Brand does not exist!',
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
    //       message: 'Size does not exist!'
    //     });
    //   }
    // }

    return this.productRepository.create(clonedPayload);
  }

  async update(
    id: string | number,
    productDto: CreateProductDto,
  ): Promise<NullableType<ProductItem>> {
    const currentProduct = await this.productRepository.findOne({
      id: id,
    });

    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product not found.',
      });
    }

    await this.productRepository.update(id, productDto);

    return this.productRepository.findOne({
      id: id,
    });
  }

  async findAllProductCategories(genderPreference?: string): Promise<string[]> {
    return await this.productRepository.findAllCategories(genderPreference);
  }

  async findAllProductSubCategories(): Promise<string[]> {
    return await this.productRepository.findAllSubCategories();
  }
}
