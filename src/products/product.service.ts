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
import { UsersService } from '../users/users.service';
import { User } from '../users/domain/user';
import { countryCodes } from '../utils/county-codes-config';
import { PurchasesProductService } from '../purchases/purchases-product.service';
import { PurchasesProducts } from '../purchases/domain/purchases-product-item.model';
import { CreatePurchasesProductDto } from '../purchases/dto/create-purchases-product.dto';

const stripe = new Stripe(
  'sk_test_51Pz922Jvyy6aJECQLPw6JS5dKvicSuKjcMzCFFFrO1YRaj7lskhlOU9w4B8Bp4wJpshvt48HaJ7SoNxhUlDM8BZq00Oq4zypuO',
);

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly brandRepository: BrandRepository,
    private readonly filesService: FilesService,
    private usersService: UsersService,
    private purchasesProductService: PurchasesProductService,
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
    // Stripe requires the amount to be in cents (smallest currency unit)
    return total * 100;
  };

  async createPaymentCheckout(id: string, items: any): Promise<any> {
    // data is not in use for now
    console.log(items);
    const currentUser: NullableType<User> = await this.usersService.findOne({
      id,
    });

    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }
    const customer: any = await stripe.customers.create({
      name: currentUser.firstName + ' ' + currentUser.lastName,
      email: currentUser.email?.toString(),
      phone: currentUser.phone?.toString(),
      address: {
        country: currentUser.country
          ? this.checkCountry(currentUser.country)
          : '',
      },
    });
    // // Lookup the payment methods available for the customer
    // const paymentMethods = await stripe.paymentMethods.list({
    //   customer: customer.customerId,
    //   type: 'card',
    // });
    // Create a Tax Calculation for the items being sold
    const taxCalculation = await this.calculateTax(items, 'usd', currentUser);
    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: this.calculateOrderAmount(items),
      currency: 'usd',
      setup_future_usage: 'off_session',
      customer: customer.customerId,
      // payment_method: paymentMethods.data[0].id,
      // In the latest version of the API, specifying the `automatic_payment_methods` parameter is optional because Stripe enables its functionality by default.
      automatic_payment_methods: {
        enabled: true,
      },
      metadata: {
        tax_calculation: taxCalculation.id,
      },
    });

    // remove item from bucket
    if (currentUser.productBag) {
      const productsToBeRemoved = items.map((item: any) => item.id);
      // easy way to filter items
      currentUser.productBag = currentUser.productBag.filter(
        (item) => !productsToBeRemoved.includes(item?.id),
      );
      const purchasesProducts: PurchasesProducts[] = currentUser.productBag.map(
        (productItem: ProductItem): PurchasesProducts => {
          return {
            ...productItem,
            joinedOn: new Date(),
            dealConfirmed: false,
          };
        },
      );
      // create purchase
      await this.purchasesProductService.create({
        purchasesProducts,
        userId: currentUser.id,
        dateOfExpiration: new Date(),
      });
    }
    await this.usersService.update(id, currentUser);

    return {
      clientSecret: paymentIntent.client_secret,
      // [DEV]: For demo purposes only, you should avoid exposing the PaymentIntent ID in the client-side code.
      dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
    };
  }

  private checkCountry(country: string) {
    const output = country.replace(/(\w+)(?:\s+|$)/g, function (_, word) {
      // uppercase first letter and add rest unchanged
      return word.charAt(0).toUpperCase() + word.substr(1);
    });
    return countryCodes[output];
  }

  private async calculateTax(items: any, currency: string, currentUser: User) {
    return await stripe.tax.calculations.create({
      currency,
      customer_details: {
        address: {
          line1: currentUser.address,
          city: currentUser.city,
          state: currentUser.state,
          postal_code: currentUser.postalCode,
          country: currentUser.country
            ? this.checkCountry(currentUser.country)
            : '',
        },
        address_source: 'shipping',
      },
      line_items: items.map((item) => this.buildLineItem(item)),
    });
  }

  private buildLineItem(item) {
    return {
      amount: item.amount, // Amount in cents
      reference: item.id, // Unique reference for the item in the scope of the calculation
    };
  }
}
