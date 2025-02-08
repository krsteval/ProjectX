import {
  HttpStatus,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PurchasesProductRepository } from './infrastructure/persistence/purchases-product.repository';
import { IPaginationOptions } from '../utils/types/pagination-options';
import { SortPurchasesProductDto } from './dto/query-purchases-products.dto';
import { PurchasesProductItem } from './domain/purchases-product-item.model';
import { CreatePurchasesProductDto } from './dto/create-purchases-product.dto';
import { NullableType } from '../utils/types/nullable.type';
import { EntityCondition } from '../utils/types/entity-condition.type';
import { UserRepository } from '../users/infrastructure/persistence/user.repository';
import { User } from '../users/domain/user';

@Injectable()
export class PurchasesProductService {
  constructor(
    private readonly purchasesProductRepository: PurchasesProductRepository,
    private readonly userRepository: UserRepository,
  ) {}

  findAll({
    sortOptions,
    paginationOptions,
    userId,
  }: {
    sortOptions?: SortPurchasesProductDto[] | null;
    paginationOptions: IPaginationOptions;
    userId: string;
  }): Promise<PurchasesProductItem[]> {
    return this.purchasesProductRepository.findManyWithPagination({
      sortOptions,
      paginationOptions,
      userId,
    });
  }
  transformProductUserMapResponse(
    productUserMap: Map<string, Array<string>>,
    users: User[],
  ) {
    // Transform for all product IDs in the Map
    return Array.from(productUserMap.entries()).map(
      ([productId, userIdsSet]) => {
        // Convert the Set to an array and map it to user objects
        const mappedUsers = Array.from(userIdsSet)
          .map((userId) => users.find((user) => user.id === userId))
          .filter((user) => user !== undefined); // Remove undefined users

        return {
          productId,
          users: mappedUsers,
        };
      },
    );
  }

  async findAllCounts(): Promise<any> {
    const purchasesProducts = await this.purchasesProductRepository.findMany();
    // map for easy mapping ids. If we don't want duplicate users for one product we can change Array to Set
    const productUserMap: Map<string, Array<string>> = new Map();
    for (let i = 0; i < purchasesProducts.length; i++) {
      const userId = purchasesProducts[i].userId.toString();
      const itemPurchasesProducts: any = purchasesProducts[i].purchasesProducts;
      // if `itemPurchasesProducts` is empty/null and return early, avoiding unnecessary operations
      if (!itemPurchasesProducts?.length) continue;

      for (let j = 0; j < itemPurchasesProducts.length; j++) {
        const productId = itemPurchasesProducts[j].id;
        if (!productUserMap.has(productId)) {
          //set empty map
          productUserMap.set(productId, []);
        }
        productUserMap.get(productId)?.push(userId);
      }
    }
    const users = await this.userRepository.findAll();

    return this.transformProductUserMapResponse(productUserMap, users);
  }

  findOne(
    fields: EntityCondition<PurchasesProductItem>,
  ): Promise<NullableType<PurchasesProductItem>> {
    return this.purchasesProductRepository.findOne(fields);
  }

  async create(
    createProfileDto: CreatePurchasesProductDto,
  ): Promise<PurchasesProductItem> {
    return this.purchasesProductRepository.create(createProfileDto);
  }

  async update(
    id: string | number,
    productDto: CreatePurchasesProductDto,
  ): Promise<NullableType<PurchasesProductItem>> {
    const currentProduct = await this.purchasesProductRepository.findOne({
      id: id,
    });

    if (!currentProduct) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Purchases Product not found.',
      });
    }

    await this.purchasesProductRepository.update(id, productDto);

    return this.purchasesProductRepository.findOne({
      id: id,
    });
  }
}
