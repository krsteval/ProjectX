import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { FavProductRepository } from './infrastructure/persistence/fav-product.repository';
import { IPaginationOptions } from '../utils/types/pagination-options';
import { SortFavProductDto } from './dto/query-fav-products.dto';
import { FavProductItem } from './domain/fav-product-item.model';
import {
  CreateFavProductDto,
  CreateFavProductId,
} from './dto/create-fav-product.dto';
import { NullableType } from '../utils/types/nullable.type';
import { EntityCondition } from '../utils/types/entity-condition.type';
import { ProductService } from '../products/product.service';
import { UsersService } from '../users/users.service';

@Injectable()
export class FavProductService {
  constructor(
    private readonly favProductRepository: FavProductRepository,
    private readonly productService: ProductService,
    private usersService: UsersService,
  ) {}

  findAll({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortFavProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<FavProductItem[]> {
    return this.favProductRepository.findManyWithPagination({
      sortOptions,
      paginationOptions,
      userId,
    });
  }

  findOne(
    fields: EntityCondition<FavProductItem>,
  ): Promise<NullableType<FavProductItem>> {
    return this.favProductRepository.findOne(fields);
  }

  async create(
    userId: string,
    createProfileDto: CreateFavProductId,
  ): Promise<NullableType<FavProductItem>> {
    const currentProduct = await this.productService.findOne({
      id: createProfileDto.id,
    });

    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Product not found.',
      });
    }
    const currentFavProduct = await this.favProductRepository.findOne({
      userId,
    });
    if (!currentFavProduct) {
      const favProduct = new CreateFavProductDto();
      favProduct.userId = userId;
      favProduct.products = [];
      favProduct.products?.push(currentProduct);
      return this.favProductRepository.create(favProduct);
    } else {
      currentFavProduct.products?.push(currentProduct);
      await this.favProductRepository.update(
        currentFavProduct.id,
        currentFavProduct,
      );
      // find user and update fav products
      const user: any = await this.usersService.findOne({
        id: userId,
      });
      user.favProducts = currentFavProduct.products;
      // update current user and update fav products
      await this.usersService.update(userId, user);

      return this.favProductRepository.findOne({
        userId,
      });
    }
  }

  async update(
    userId: string,
    id: string | number,
  ): Promise<NullableType<FavProductItem>> {
    const currentFavProduct = await this.favProductRepository.findOne({
      userId,
    });
    if (!currentFavProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Fav Product not found.',
      });
    }
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    currentFavProduct.products = currentFavProduct.products?.filter(
      (x) => x.id.toString() !== id.toString(),
    );

    await this.favProductRepository.update(
      currentFavProduct.id,
      currentFavProduct,
    );
    const user: any = await this.usersService.findOne({
      id: userId,
    });
    user.favProducts = currentFavProduct.products;
    await this.usersService.update(userId, user);

    return this.favProductRepository.findOne({
      userId,
    });
  }
}
