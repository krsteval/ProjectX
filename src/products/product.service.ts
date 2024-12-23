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
import Stripe from 'stripe';
const stripe = new Stripe(
  'sk_test_51Pz922Jvyy6aJECQLPw6JS5dKvicSuKjcMzCFFFrO1YRaj7lskhlOU9w4B8Bp4wJpshvt48HaJ7SoNxhUlDM8BZq00Oq4zypuO',
);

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

  async createPayment(id, data: any): Promise<any> {
    // data is not in use for now
    console.log(data);
    const dbProduct = await this.productRepository.findOne({ id });
    if (!dbProduct || !dbProduct.stripeProductId) {
      throw new UnprocessableEntityException({
        status: HttpStatus.NOT_FOUND,
        message: 'Product Not found',
      });
    }
    const product = await stripe.products.retrieve(dbProduct.stripeProductId);
    if (!product || !product.default_price) {
      throw new UnprocessableEntityException({
        status: HttpStatus.NOT_FOUND,
        message: 'Product Not found on stripe',
      });
    }
    const price = await stripe.prices.retrieve(
      product.default_price.toString(),
    );
    // Use an existing Customer ID if this is a returning customer.
    const customer = await stripe.customers.create();
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2024-06-20' },
    );
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Number(price.unit_amount),
      currency: price.currency,
      customer: customer.id,
      // In the latest version of the API, specifying the `automatic_payment_methods` parameter
      // is optional because Stripe enables its functionality by default.
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      paymentIntent: paymentIntent.client_secret,
      ephemeralKey: ephemeralKey.secret,
      customer: customer.id,
      publishableKey:
        'pk_test_51Pz922Jvyy6aJECQ0sdsgLdhZiNR6CfraveCP1M9nJcMMYIaStODShh8AG2yH2qMl1qA2qfzAb9asPs3cvoLjn7X00PUA7YYEJ',
    };
  }

  public calculateOrderAmount = (items) => {
    // Calculate the order total on the server to prevent
    // people from directly manipulating the amount on the client
    let total = 0;
    items.forEach((item) => {
      total += item.amount;
    });
    return total;
  };
  async createPaymentCheckout(items: any): Promise<any> {
    // data is not in use for now
    console.log(items);

    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: this.calculateOrderAmount(items),
      currency: 'usd',
      // In the latest version of the API, specifying the `automatic_payment_methods` parameter is optional because Stripe enables its functionality by default.
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      clientSecret: paymentIntent.client_secret,
      // [DEV]: For demo purposes only, you should avoid exposing the PaymentIntent ID in the client-side code.
      dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
    };
  }
}
