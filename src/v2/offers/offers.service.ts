import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Offer } from './offer.schema';
import {
  AdminAllowedOfferStatusEnum,
  deliveryMethodMap,
  deliveryMethods,
  DeliveryMethodStatusEnum,
  OfferStatusEnum,
  PurchaseStatusEnum,
} from './types';
import { Product } from '../products/product.schema';
import {
  ServiceResponseArray,
  ServiceResponseObject,
} from '../../utils/json-api-response.interceptor';
import {
  CreateMultipleOfferPurchasesDto,
  CreateOfferDto,
  CreateOfferPurchaseDto,
  UpdateOfferDto,
} from './offers.dto';
import { BrandsService } from '../brands/brands.service';
import { CATEGORIES } from '../categories/consts';
import {
  ACTIVE_OFFER_QUERY,
  ACTIVE_TO_EXPIRED_OFFER_QUERY,
  UPCOMING_TO_ACTIVE_OFFER_QUERY,
} from './constants';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RoleEnum } from '../../roles/roles.enum';
import { GroupPurchasesService } from '../group-purchases/group-purchases.service';
import { Brand } from '../brands/brand.schema';
import { UsersService } from '../../users/users.service';
import Stripe from 'stripe';
import { countryCodes } from '../../utils/county-codes-config';
import { User } from '../../users/domain/user';
import { MailService } from '../../mail/mail.service';

const stripe = new Stripe(
  'sk_test_51Pz922Jvyy6aJECQLPw6JS5dKvicSuKjcMzCFFFrO1YRaj7lskhlOU9w4B8Bp4wJpshvt48HaJ7SoNxhUlDM8BZq00Oq4zypuO',
);

@Injectable()
export class OffersService {
  constructor(
    @InjectModel(Offer.name) private offerModel: Model<Offer>,
    private readonly brandService: BrandsService,
    private readonly groupPurchaseService: GroupPurchasesService,
    private readonly usersService: UsersService,
    @InjectConnection()
    private readonly connection: Connection,
    private mailService: MailService,
  ) {}

  // FIRST CREATE A PRODUCT AND THEN CREATE AN OFFER BASED ON THAT PRODUCT
  // DO NOT CREATE AN OFFER WITHOUT A PRODUCT AS IT WILL NOT BE ABLE TO BE UPDATED
  async create(
    offerData: CreateOfferDto,
  ): Promise<ServiceResponseObject<Offer>> {
    const {
      brandId,
      categoryId,
      availableSizes,
      sizes,
      referenceNumber,
      compositionCare,
      deliveryReturns,
      productId,
    } = offerData;
    // Retrieve brand or throw error if not found
    const brand = await this.brandService.findById(brandId).catch(() => {
      throw new BadRequestException(['invalid brand']);
    });

    // Check if an offer with the same name (case-insensitive) exists
    const existingOffer = await this.offerModel.findOne({
      name: { $regex: `^${offerData.name}$`, $options: 'i' },
    });

    if (
      existingOffer &&
      [OfferStatusEnum.ACTIVE, OfferStatusEnum.UPCOMING].includes(
        existingOffer.status,
      )
    ) {
      throw new ConflictException(['offer is active or upcoming']);
    }

    // Determine offer status based on start date
    const now = new Date();
    const status =
      new Date(offerData.startsAt) < now
        ? OfferStatusEnum.ACTIVE
        : OfferStatusEnum.UPCOMING;

    // check if there is a availableSizes key with value > 0
    const hasAvailableSizes = Object.values(availableSizes).some(
      (quantity) => typeof quantity === 'number' && quantity > 0,
    );

    if (!hasAvailableSizes) {
      throw new BadRequestException([
        'at least one size must have quantity > 0',
      ]);
    }
    const formattedAvailableSizes = sizes.reduce((acc, size) => {
      acc[size] = availableSizes[size] || 0;
      return acc;
    }, {});

    let discountPercentage = 0;
    // Avoid division by zero and undefined
    if (offerData.retailPrice > offerData.price) {
      const diff = offerData.price - offerData.retailPrice;
      const percentage = (diff / offerData.price) * 100;
      discountPercentage = Math.round(percentage * 100) / 100; // round to 2 decimals
    }

    // Create and save the new offer
    const newOffer = new this.offerModel({
      ...offerData,
      status,
      brandName: brand.data.name,
      categoryName: CATEGORIES[categoryId].name,
      availableSizes: formattedAvailableSizes,
      referenceNumber: referenceNumber || 'N/A',
      compositionCare: compositionCare || 'N/A',
      deliveryReturns: deliveryReturns || 'N/A',
      discountPercentage,
      productId,
    });

    try {
      return { data: await newOffer.save() };
    } catch (error) {
      console.log('error creating offer', error);
      throw new BadRequestException([error.message]);
    }
  }

  // DO NOT CHANGE this function to update the other offer properties
  // THIS IS DONE ON PURPOSE TO AVOID UNINTENDED BEHAVIOR
  // 1. Either update the product
  // 2. Or cancel the offer and create a new one
  async update(id: string, updates: UpdateOfferDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['offer not found']);
    }

    if (!updates.expiresAt && !updates.startsAt && !updates.status) {
      throw new BadRequestException([
        'at least one of expiresAt, startsAt and status must be provided',
      ]);
    }

    const offer = await this.offerModel.findById(id);

    if (!offer) {
      throw new NotFoundException(['offer not found']);
    }

    if (
      offer.status !== OfferStatusEnum.UPCOMING &&
      offer.status !== OfferStatusEnum.ACTIVE
    ) {
      throw new ConflictException([
        'cannot update offer that is not upcoming or active',
      ]);
    }

    // update the expiresAt if it is provided
    if (updates.expiresAt) {
      offer.expiresAt = new Date(updates.expiresAt);
    }

    // only update the startsAt if the offer is upcoming (active offers already have a startsAt date in the past)
    if (updates.startsAt && offer.status === OfferStatusEnum.UPCOMING) {
      offer.startsAt = new Date(updates.startsAt);
    }

    // admins can mark as completed or cancel an active offer (Check OfferStatusEnum)
    // admins can only activate or cancel an upcoming offer (Check OfferStatusEnum)
    if (updates.status) {
      if (
        offer.status === OfferStatusEnum.UPCOMING &&
        updates.status === AdminAllowedOfferStatusEnum.COMPLETED
      ) {
        throw new ConflictException([
          'cannot mark as completed an upcoming offer',
        ]);
      }

      if (
        offer.status === OfferStatusEnum.ACTIVE &&
        updates.status === AdminAllowedOfferStatusEnum.ACTIVE
      ) {
        throw new ConflictException(['cannot mark as active an active offer']);
      }

      // if the offer is set from upcoming to active, set the startsAt date to the current date
      if (
        offer.status === OfferStatusEnum.UPCOMING &&
        updates.status === AdminAllowedOfferStatusEnum.ACTIVE
      ) {
        offer.startsAt = new Date();
      }

      offer.status = updates.status as unknown as OfferStatusEnum;

      // update the expiresAt if it is provided
      if (updates.expiresAt) {
        offer.expiresAt = new Date(updates.expiresAt);
      }
    }

    // update the optional params
    if (updates.referenceNumber) {
      offer.referenceNumber = updates.referenceNumber;
    }
    if (updates.compositionCare) {
      offer.compositionCare = updates.compositionCare;
    }
    if (updates.deliveryReturns) {
      offer.deliveryReturns = updates.deliveryReturns;
    }

    try {
      return { data: await offer.save() };
    } catch (error) {
      console.log('error updating offer', error);
      throw new BadRequestException([error.message]);
    }
  }

  async findAll({
    search,
    brand,
    category,
    status,
    page = 1,
    limit = 25,
    role,
  }: {
    search?: string;
    brand?: string;
    category?: string;
    status?: OfferStatusEnum;
    page?: number;
    limit?: number;
    role?: RoleEnum;
  }): Promise<ServiceResponseArray<Product>> {
    // If the role is user, only return active offers
    if (role === RoleEnum.user) {
      status = OfferStatusEnum.ACTIVE;
    }

    const skip = (page - 1) * limit;
    let query = {};

    // If search is provided, add a query to the search
    if (search && search.length > 0) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { brandName: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
        ],
      };
    }

    query = {
      ...query,
      ...(status && { status }),
      ...(brand && { brandName: brand }),
      ...(category && { categoryName: category }),
    };

    const [offers, total] = await Promise.all([
      this.offerModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.offerModel.countDocuments(query),
    ]);

    const offerIds: string[] = offers.map((o) => o._id.toString());
    const groupPurchase = await this.groupPurchaseService.findAllUserOffer({
      offerIds,
    });
    for (let i = 0; i < offers.length; i++) {
      const purchase = groupPurchase.data.filter(
        (item) => item.offerId === offers[i].id,
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      offers[i] = {
        ...offers[i].toObject(),
        id: offers[i]._id.toString(),
        _id: offers[i]._id.toString(),
        buyBy,
      } as any;
    }
    return {
      data: offers,
      total,
      page,
      limit,
    };
  }

  async findSearchWithAll({
    brands,
    categories,
    sizes,
    colors,
    lastSizeLeft,
    minPrice,
    maxPrice,
    gender,
    search,
    orderBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 25,
  }: {
    brands?: string[];
    categories?: string[];
    sizes?: string[];
    colors?: string[];
    lastSizeLeft?: boolean;
    minPrice?: number;
    maxPrice?: number;
    gender: string;
    search?: string;
    orderBy?: string;
    order?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Offer>> {
    // If the role is user, only return active offers

    const genderQuery = ['unisex'];
    genderQuery.push(gender);

    const skip = (page - 1) * limit;
    let query = {};

    // If search is provided, add a query to the search
    if (search && search.length > 0) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { brandName: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
        ],
      };
    }

    query = {
      ...query,
      ...(brands && { brandId: { $in: brands } }),
      ...(categories && { categoryId: { $in: categories } }),
      ...(sizes && { sizes: { $in: sizes } }),
      ...(colors && { baseColor: { $in: colors } }),
      ...(minPrice && { price: { $gte: minPrice } }),
      ...(maxPrice && { price: { $lte: maxPrice } }),
      ...(gender && {
        gender: {
          $in: genderQuery,
        },
      }),
      // ...(lastSize && { availableSizes: { $lte: maxPrice } }),
    };

    if (orderBy === 'newest') {
      orderBy = 'createdAt';
      order = 'desc';
    } else if (orderBy === 'recommended') {
      orderBy = 'brandName';
      order = 'desc';
    }
    const sortDirection: 1 | -1 = order.toLowerCase() === 'asc' ? 1 : -1;
    // Build a sort object dynamically
    const sort: { [key: string]: 1 | -1 } = { [orderBy]: sortDirection };

    // eslint-disable-next-line prefer-const
    let [offers, total] = await Promise.all([
      this.offerModel.find(query).sort(sort).skip(skip).limit(limit).exec(),
      this.offerModel.countDocuments(query),
    ]);

    if (lastSizeLeft) {
      offers = offers.filter((offer) => {
        const quantities = Object.values(offer.availableSizes);
        const countAboveZero = quantities.filter((qty) => qty > 0).length;
        const countZero = quantities.filter((qty) => qty === 0).length;
        // Must have exactly one >0, rest 0, and at least one size offered
        return (
          countAboveZero === 1 &&
          countAboveZero + countZero === quantities.length
        );
      });
    }

    const offerIds: string[] = offers.map((o) => o._id.toString());
    const groupPurchase = await this.groupPurchaseService.findAllUserOffer({
      offerIds,
    });
    for (let i = 0; i < offers.length; i++) {
      const purchase = groupPurchase.data.filter(
        (item) => item.offerId === offers[i].id,
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      offers[i] = {
        ...offers[i].toObject(),
        id: offers[i]._id.toString(),
        _id: offers[i]._id.toString(),
        buyBy,
      } as any;
    }
    return {
      data: offers,
      total: lastSizeLeft ? offers.length : total,
      page,
      limit,
    };
  }

  async findAllByIds({
    ids,
  }: {
    ids: string[];
  }): Promise<ServiceResponseArray<Offer>> {
    const [offers] = await Promise.all([
      this.offerModel
        .find({
          _id: { $in: ids },
          status: { $in: [OfferStatusEnum.ACTIVE, OfferStatusEnum.UPCOMING] },
        })
        .sort({ createdAt: -1 })
        .exec(),
    ]);

    return {
      data: offers,
      total: offers.length,
      page: 1,
      limit: offers.length,
    };
  }

  async findOne(query: {
    id: string;
    role: RoleEnum;
  }): Promise<ServiceResponseObject<Offer>> {
    const { id, role } = query;

    // If the role is user, only return active offer
    const status = role === RoleEnum.user ? OfferStatusEnum.ACTIVE : undefined;

    if (!id || !Types.ObjectId.isValid(id)) {
      throw new NotFoundException(['offer not found']);
    }

    const offer = await this.offerModel.findOne({
      _id: id,
      ...(status && { status }),
    });

    if (!offer) {
      throw new NotFoundException(['offer not found']);
    }

    offer.similarOffers = await this.offerModel
      .find({
        brandName: offer.brandName,
        categoryName: offer.categoryName,
      })
      .sort({ createdAt: -1 })
      .limit(20)
      .exec();

    const buyBy: any[] = [];
    const groupPurchase = await this.groupPurchaseService.findAllUserOffer({
      offerIds: [offer.id],
    });
    const purchase = groupPurchase.data.filter(
      (item) => item.offerId.toString() === offer.id.toString(),
    );
    for (let j = 0; j < purchase.length; j++) {
      purchase[j].user.id =
        purchase[j].user.id || purchase[j].user._id.toString();
      delete purchase[j].user._id;
      buyBy.push(purchase[j].user);
    }
    offer.buyBy = buyBy;
    return { data: offer };
  }

  async findAllBrandsWithActiveOffers({
    category,
    page = 1,
    limit = 25,
  }: {
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Brand>> {
    const skip = (page - 1) * limit;
    // Filter active offers by category if provided
    const query = {
      ...(category && { categoryName: category }),
      ...ACTIVE_OFFER_QUERY,
    };
    const result = await this.offerModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            id: '$brandId',
          },
        },
      }, // Get unique brand id/name pairs
      { $sort: { '_id.name': -1 } }, // Sort by brand name descending
      {
        $facet: {
          paginatedBrands: [
            { $skip: skip }, // Skip for pagination
            { $limit: limit }, // Limit results
          ],
          totalCount: [{ $count: 'total' }], // Count unique brands
        },
      },
    ]);

    // Extract results
    const brandIds = result[0].paginatedBrands.map(
      (b: { _id: { id: string } }) => b._id.id,
    );
    const brands = await this.brandService.findAllByIds(brandIds);
    const total = result[0].totalCount[0]?.total || 0;

    return {
      data: brands.data,
      total,
      page,
      limit,
    };
  }

  async findAllBrands({
    search,
    page = 1,
    limit = 1000,
  }: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<Brand>> {
    return await this.brandService.findAll({
      search,
      page,
      limit,
    });
  }

  async findAllCategoriesWithActiveOffers({
    brand,
    page = 1,
    limit = 25,
  }: {
    brand?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseArray<string>> {
    const skip = (page - 1) * limit;

    // Filter active offers by brand if provided
    const query = {
      ...(brand && { brandName: brand }),
      ...ACTIVE_OFFER_QUERY,
    };

    const result = await this.offerModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            id: '$categoryId',
            name: '$categoryName',
          },
        },
      }, // Get unique category names
      { $sort: { '_id.name': -1 } }, // Sort category names in descending order
      {
        $facet: {
          paginatedCategories: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'total' }],
        },
      },
    ]);

    const categories = result[0].paginatedCategories.map((c) => c._id);
    const total = result[0].totalCount[0]?.total || 0;

    return {
      data: categories,
      total,
      page,
      limit,
    };
  }

  async createPurchase(
    data: CreateOfferPurchaseDto & {
      offerId: string;
      userId: string;
      userRole: RoleEnum;
    },
  ) {
    const { offerId, userId, size } = data;
    // TODO: Get quantity from the purchaseData
    const quantity = 1;

    if (!offerId || !Types.ObjectId.isValid(offerId)) {
      throw new BadRequestException(['invalid offer id']);
    }

    if (!userId) {
      throw new BadRequestException(['user not found']);
    }

    // 1. Checks if offer exists and it is active
    const offerExists = await this.offerModel.findOne({
      _id: offerId,
      status: OfferStatusEnum.ACTIVE,
    });

    if (!offerExists) {
      throw new UnprocessableEntityException(['offer is not active']);
    }

    let session;

    try {
      session = await this.connection.startSession();
      session.startTransaction();

      // 2. Checks if the size is available and has enough stock and update the stock
      const updatedStockOffer = await this.offerModel.findOneAndUpdate(
        {
          _id: offerId,
          status: OfferStatusEnum.ACTIVE,
          [`availableSizes.${size}`]: { $gte: quantity },
        },
        { $inc: { [`availableSizes.${size}`]: -quantity } },
        { new: true, session },
      );

      if (!updatedStockOffer) {
        await session?.abortTransaction();
        throw new ConflictException(['insufficient stock for selected size']);
      }
      const offersLeftToConfirmDeal: number | undefined =
        updatedStockOffer.toJSON().offersLeftToConfirmDeal;
      const allCompleted = offersLeftToConfirmDeal === 0;
      // CHECK IF IS LAST ITEM FROM OFFER
      if (allCompleted) {
        // first complete offer
        await this.offerModel.updateOne(
          {
            _id: offerId,
          },
          {
            status: OfferStatusEnum.COMPLETED,
          },
        );
        // TODO: updatedStockOffer is last one charge all pending offers
      }
      // 3. Create the purchase
      const purchase = await this.groupPurchaseService.create(
        {
          ...data,
          price: offerExists.price,
          purchaseStatus: allCompleted
            ? PurchaseStatusEnum.CONFIRMED
            : PurchaseStatusEnum.PENDING,
        },
        { session },
      );

      await session.commitTransaction();
      const currentUser = await this.usersService.findOne({
        id: userId,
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
      const taxCalculation = await this.calculateTax(
        { amount: offerExists.price, id: offerId },
        'usd',
        currentUser,
      );

      const deliveryMethod =
        data.deliveryMethod || DeliveryMethodStatusEnum.STANDARD;
      const deliveryMethodPrice = deliveryMethodMap[deliveryMethod].price;

      const originalAmount = offerExists.price / 100; // The base product amount in dollars for calculation and convert cents to dollars
      // Calculate the processing fee dynamically
      const feePercentage = 0.029; // Stripe's percentage fee (e.g., 2.9%)
      const fixedFee = 0.3; // Stripe's fixed fee per transaction (e.g., $0.30)
      const processingFee =
        (originalAmount + fixedFee) / (1 - feePercentage) - originalAmount;

      // Convert processing fee to cents (Stripe processes amounts in the smallest currency unit)
      // Add deliveryMethodPrice to the fee calculation
      const feeAmount =
        Math.ceil(processingFee * 100) + Math.ceil(deliveryMethodPrice * 100); // e.g., $3.00 -> 300 cents plus delivery

      // Create a PaymentIntent with the order amount and currency
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Number(offerExists.price) * 100 + feeAmount,
        currency: 'usd',
        setup_future_usage: 'off_session',
        receipt_email: data.billingEmail,
        description: offerExists.description,
        customer: customer.id,
        // payment_method: paymentMethods.data[0].id,
        // In the latest version of the API, specifying the `automatic_payment_methods` parameter is optional because Stripe enables its functionality by default.
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          feeAmount,
          deliveryMethod,
          deliveryMethodPrice,
          tax_calculation: taxCalculation.id,
          offerId: offerExists.id,
          status: 'pending',
          userId,
          productName: offerExists.name,
          size,
          imageUrl: offerExists.images[0],
        },
        capture_method: 'automatic', // or 'manual' if you want to capture later
        // Optionally set: confirmation_method: 'manual'
      });

      try {
        await this.mailService.offerPurchase({
          to: data.billingEmail,
          data: {
            productName: offerExists.name,
            retailPrice: offerExists.price.toString(),
            size,
            imageUrl: offerExists.images[0],
            description: offerExists.description,
          },
        });
      } catch (e) {
        console.error('error mailing purchase', e);
      }

      return {
        data: {
          ...purchase.data.toJSON(),
          clientSecret: paymentIntent.client_secret,
          // [DEV]: For demo purposes only, you should avoid exposing the PaymentIntent ID in the client-side code.
          dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
        } as any,
      };
    } catch (error) {
      await session?.abortTransaction();

      // Rethrow the error if it is a known exception
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      console.error('error creating purchase', error);
      throw new InternalServerErrorException([error.message]);
    } finally {
      await session?.endSession();
    }
  }

  async createPurchases(
    data: CreateMultipleOfferPurchasesDto & {
      userId: string;
      userRole: RoleEnum;
    },
  ) {
    const { purchaseOffers, userId } = data;
    // TODO: Get quantity from the purchaseData
    const quantity = 1;

    if (!userId) {
      throw new BadRequestException(['user not found']);
    }

    const existingOffers: any = [];
    // check all offer ids
    for (let i = 0; i < purchaseOffers.length; i++) {
      const offerId = purchaseOffers[i].offerId;
      // check offer
      if (!offerId || !Types.ObjectId.isValid(offerId)) {
        throw new BadRequestException(['invalid offer id']);
      }

      // 1. Checks if offer exists and it is active
      const offerExists = await this.offerModel.findOne({
        _id: offerId,
        status: OfferStatusEnum.ACTIVE,
      });

      if (!offerExists) {
        throw new UnprocessableEntityException(['offer is not active']);
      }
      if (offerExists.status !== OfferStatusEnum.ACTIVE) {
        throw new UnprocessableEntityException(['offer is expired']);
      }
      // check if all sizes are added
      if (offerExists.availableSizes[purchaseOffers[i].size] < quantity) {
        throw new ConflictException([
          'insufficient stock for selected size, for offer ' + offerExists.name,
        ]);
      }
      existingOffers.push(offerExists);
    }

    const currentUser = await this.usersService.findOne({
      id: userId,
    });

    if (!currentUser) {
      throw new UnprocessableEntityException({
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'User not found. Try with new one!',
      });
    }
    const purchasesData: any = [];

    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      for (let i = 0; i < existingOffers.length; i++) {
        const session1 = await this.connection.startSession();
        session1.startTransaction();

        // 2. Checks if the size is available and has enough stock and update the stock
        const updatedStockOffer = await this.offerModel.findOneAndUpdate(
          {
            _id: existingOffers[i].id,
            status: OfferStatusEnum.ACTIVE,
            [`availableSizes.${purchaseOffers[i].size}`]: { $gte: quantity },
          },
          { $inc: { [`availableSizes.${purchaseOffers[i].size}`]: -quantity } },
          { new: true, session1 },
        );
        await session1.commitTransaction();

        if (!updatedStockOffer) {
          await session.abortTransaction();
          throw new ConflictException(['insufficient stock for selected size']);
        }
        // updatedStockOffer is last one charge all pending offers

        const availableSizesCount = Object.values(
          updatedStockOffer.toJSON()['availableSizes'] as Record<
            string,
            number
          >,
        ).reduce((total, num) => total + num, 0);

        let purchaseStatus = PurchaseStatusEnum.PENDING;
        // CHECK IF IS LAST ITEM FROM OFFER
        if (availableSizesCount.toString() === '0') {
          purchaseStatus = PurchaseStatusEnum.CONFIRMED;
          // first complete offer
          await this.offerModel.updateOne(
            {
              _id: existingOffers[i].toJSON().id,
            },
            {
              status: OfferStatusEnum.COMPLETED,
            },
          );
          // TODO: updatedStockOffer is last one charge all pending offers

          // update all purchases where current offer is completed
          await this.groupPurchaseService.updateStatus(
            existingOffers[i].toJSON().id,
            { purchaseStatus: PurchaseStatusEnum.CONFIRMED },
          );
        }

        // 3. Create the purchase
        const purchase = await this.groupPurchaseService.create({
          ...data,
          purchaseStatus,
          size: purchaseOffers[i].size,
          price: existingOffers[i].price,
          offerId: existingOffers[i].id,
        });
        purchasesData.push(purchase);

        try {
          // send email for each offer
          await this.mailService.offerPurchase({
            to: data.billingEmail,
            data: {
              productName: existingOffers[i].name,
              retailPrice: existingOffers[i].price.toString(),
              size: purchaseOffers[i].size,
              imageUrl: existingOffers[i].images[0],
              description: existingOffers[i].description,
            },
          });
        } catch (e) {
          console.error('error mailing purchase', e);
        }
      }
      // create customer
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

      const offers: any = [];
      let totalAmount = 0;

      // If you need to sum tax, collect all, or call calc once for cart:
      const taxMeta: any[] = [];

      let feeAmount = 0; // e.g., $3.00 -> 300 cents

      for (const item of purchasesData) {
        const { offerId, size } = item.data.toJSON();
        const offer = await this.offerModel.findById(offerId);

        if (!offer) throw new NotFoundException(`Offer ${offerId} not found`);

        // Calculate item tax (optionally, sum separately if you have cart-level tax)
        const taxCalculation = await this.calculateTax(
          { amount: offer.price, id: offerId },
          'usd',
          currentUser,
        );

        const type: DeliveryMethodStatusEnum =
          data.deliveryMethod || DeliveryMethodStatusEnum.STANDARD;

        const method = deliveryMethods.find((x) => x.type === type);

        const deliveryMethodPrice = method ? method.price : 1; // or a default value

        const originalAmount = offer.price / 100; // The base product amount in dollars for calculation and convert cents to dollars
        // Calculate the processing fee dynamically
        const feePercentage = 0.029; // Stripe's percentage fee (e.g., 2.9%)
        const fixedFee = 0.3; // Stripe's fixed fee per transaction (e.g., $0.30)
        const processingFee =
          (originalAmount + fixedFee) / (1 - feePercentage) - originalAmount;

        // Convert processing fee to cents (Stripe processes amounts in the smallest currency unit)
        feeAmount +=
          Math.ceil(processingFee * 100) + Math.ceil(deliveryMethodPrice * 100); // e.g., $3.00 -> 300 cents

        offers.push({
          offerId: offer.id,
          amount: offer.price,
          name: offer.name,
          description: offer.description,
          imageUrl: offer.images[0],
          size,
          taxCalculationId: taxCalculation.id,
          // any other metadata as needed
        });
        totalAmount += Number(offer.price) * 100; // cents for Stripe
        taxMeta.push(taxCalculation.id); // Or sum taxes if needed
      }

      // Create a single PaymentIntent for the totalAmount
      const paymentIntent = await stripe.paymentIntents.create({
        amount: totalAmount + feeAmount,
        currency: 'usd',
        setup_future_usage: 'off_session',
        receipt_email: data.billingEmail,
        description: offers.map((o: any) => o.name).join(', '),
        customer: customer.id,
        automatic_payment_methods: { enabled: true },
        metadata: {
          offers: JSON.stringify(
            offers.map(({ offerId, amount, size }) => ({
              offerId,
              amount,
              size,
            })),
          ),
          tax_calculation_ids: JSON.stringify(taxMeta),
          userId,
          status: 'pending',
          // Add more metadata as needed
        },
        capture_method: 'automatic',
      });
      const purshases: any[] = [];
      purchasesData.map((p) => purshases.push(p.data.toJSON()));
      return {
        data: {
          purshases,
          customer,
          clientSecret: paymentIntent.client_secret,
          // [DEV]: For demo purposes only, you should avoid exposing the PaymentIntent ID in the client-side code.
          dpmCheckerLink: `https://dashboard.stripe.com/settings/payment_methods/review?transaction_id=${paymentIntent.id}`,
        } as any,
      };
    } catch (error) {
      await session?.abortTransaction();

      // Rethrow the error if it is a known exception
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      console.error('error creating purchase', error);
      throw new InternalServerErrorException([error.message]);
    } finally {
      await session?.endSession();
    }
  }

  private checkCountry(country: string) {
    const output = country.replace(/(\w+)(?:\s+|$)/g, function (_, word) {
      // uppercase first letter and add rest unchanged
      return word.charAt(0).toUpperCase() + word.substr(1);
    });
    return countryCodes[output];
  }

  private async calculateTax(item: any, currency: string, currentUser: User) {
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
      line_items: [
        {
          amount: item.amount, // Amount in cents
          reference: item.id, // Unique reference for the item in the scope of the calculation
        },
      ],
    });
  }

  @Cron(CronExpression.EVERY_2_HOURS)
  async handleOfferStatusCron() {
    console.log('handleOfferStatusCron: Cron job started');

    try {
      // Update offers that were upcoming to active
      const result1 = await this.offerModel
        .find(UPCOMING_TO_ACTIVE_OFFER_QUERY)
        .updateMany({}, { $set: { status: OfferStatusEnum.ACTIVE } });

      console.log(
        'handleOfferStatusCron: UPCOMING_TO_ACTIVE_OFFER_QUERY',
        result1,
      );
    } catch (error) {
      console.error(
        'handleOfferStatusCron: UPCOMING_TO_ACTIVE_OFFER_QUERY: Error',
        error,
      );
    }

    try {
      // Update offers that were active to expired
      const result2 = await this.offerModel
        .find(ACTIVE_TO_EXPIRED_OFFER_QUERY)
        .updateMany({}, { $set: { status: OfferStatusEnum.EXPIRED } });

      console.log(
        'handleOfferStatusCron: ACTIVE_TO_EXPIRED_OFFER_QUERY',
        result2,
      );
    } catch (error) {
      console.error(
        'handleOfferStatusCron: ACTIVE_TO_EXPIRED_OFFER_QUERY: Error',
        error,
      );
    }

    console.log('handleOfferStatusCron: Cron job executed');
  }

  async findAllHome({
    userId,
    gender,
    page = 1,
    limit = 5,
  }: {
    userId?: string;
    gender?: string;
    page?: number;
    limit?: number;
  }): Promise<ServiceResponseObject<any>> {
    const skip = (page - 1) * limit;
    let query = {};
    let user;
    if (userId && Types.ObjectId.isValid(userId)) {
      user = await this.usersService.findOne({
        id: userId,
      });
    }
    query = {
      ...query,
      status: OfferStatusEnum.ACTIVE,
    };

    const offersJson = await this.offerModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const offerIds: string[] = offersJson.map((o) => o._id.toString());
    const groupPurchase = await this.groupPurchaseService.findAllUserOffer({
      offerIds,
    });
    const offers = offersJson.map((offer) => {
      const purchase = groupPurchase.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer.toJSON(),
        buyBy,
      };
    });

    const lastSizeLeftJson = await this.offerModel
      .aggregate([
        {
          // Unwind "availableSizes" into array of key-value
          $addFields: {
            availableSizesArray: { $objectToArray: '$availableSizes' },
          },
        },
        {
          // Filter: all values must be 1, and must exist (non-empty)
          $match: {
            status: OfferStatusEnum.ACTIVE,
            $expr: {
              // Is there at least one element with value 1?
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: '$availableSizesArray',
                      as: 'sz',
                      cond: { $eq: ['$$sz.v', 1] },
                    },
                  },
                },
                0,
              ],
            },
          },
        },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    const offerIdsLastSize: string[] = lastSizeLeftJson.map((o) =>
      o._id.toString(),
    );
    const groupPurchaseLastSize =
      await this.groupPurchaseService.findAllUserOffer({
        offerIds: offerIdsLastSize,
      });
    const lastSizeLeft = lastSizeLeftJson.map((offer) => {
      const purchase = groupPurchaseLastSize.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer,
        id: offer._id.toString(),
        _id: offer._id.toString(),
        buyBy,
      };
    });

    const brands = await this.brandService.findAllHome({ page, limit: 20 });

    query = {
      ...query,
      status: OfferStatusEnum.UPCOMING,
    };
    const arrivingSoonJson = await this.offerModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();

    const offerIdsArrivingSoon: string[] = lastSizeLeftJson.map((o) =>
      o._id.toString(),
    );
    const groupPurchaseArrivingSoon =
      await this.groupPurchaseService.findAllUserOffer({
        offerIds: offerIdsArrivingSoon,
      });
    const arrivingSoon = arrivingSoonJson.map((offer) => {
      const purchase = groupPurchaseArrivingSoon.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer,
        _id: offer._id.toString(),
        id: offer._id.toString(),
      };
    });

    const shoppingPreference: string[] = ['unisex'];
    if (user && user.shoppingPreference && user.shoppingPreference.length > 0) {
      shoppingPreference.push(user.shoppingPreference);
    } else if (
      gender &&
      gender.length > 0 &&
      (gender.toLowerCase() === 'male' || gender.toLowerCase() === 'female')
    ) {
      shoppingPreference.push(gender.toLowerCase());
    } else {
      shoppingPreference.push('male', 'female');
    }
    let favBrands: string[] = [];
    if (user && user.favoriteBrands) {
      favBrands = user.favoriteBrands.map((brand) => brand.name);
    } else {
      favBrands = brands.map((brand) => brand.name);
    }

    const preferredSizes: string[] = [];
    if (user && user.preferredSizesTop) {
      preferredSizes.push(user.preferredSizesTop);
    } else {
      preferredSizes.push(
        'XXS',
        'XS',
        'S',
        'M',
        'L',
        'XL',
        'XXL',
        '3XL',
        '4XL',
        '2T',
        '3T',
        '4T',
        '5',
        '6',
        '7',
        '8',
        '10',
        '12',
        '14',
        '16',
      );
    }
    if (user && user.preferredSizesBottoms) {
      preferredSizes.push(user.preferredSizesBottoms);
    }

    if (user && user.preferredSizesShoes) {
      preferredSizes.push(user.preferredSizesShoes);
    } else {
      preferredSizes.push(
        '0',
        '0.5',
        '1',
        '1.5',
        '2',
        '2.5',
        '3',
        '3.5',
        '4',
        '4.5',
        '5',
        '5.5',
        '6',
        '6.5',
        '7',
        '7.5',
        '8',
        '8.5',
        '9',
        '9.5',
        '10',
        '10.5',
        '11',
        '11.5',
        '12',
        '12.5',
        '13',
        '13.5',
        '14',
        '14.5',
        '15',
        '16',
        '17',
        '18',
      );
    }
    query = {
      ...query,
      status: OfferStatusEnum.ACTIVE,
      gender: {
        $in: shoppingPreference,
      },
      brandName: {
        $in: favBrands,
      },
      sizes: {
        // Remove duplicates by creating a Set and converting it back to an array
        $in: Array.from(new Set(preferredSizes)),
      },
    };
    const offersPreferanceJson = await this.offerModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec();
    const itemsForYou = offersPreferanceJson.map((purchase) => ({
      ...purchase,
      _id: purchase._id.toString(),
      id: purchase._id.toString(),
    }));

    const trendingNowJson = await this.offerModel
      .aggregate([
        {
          // Unwind "availableSizes" into array of key-value
          $addFields: {
            availableSizesArray: { $objectToArray: '$availableSizes' },
          },
        },
        {
          // Filter: all values must be 1, and must exist (non-empty)
          $match: {
            status: OfferStatusEnum.ACTIVE,
            updatedAt: { $gte: new Date(Date.now() - 12 * 60 * 60 * 1000) },
            $expr: {
              // Is there at least one element with value 1?
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: '$availableSizesArray',
                      as: 'sz',
                      cond: { $eq: ['$$sz.v', 3] },
                    },
                  },
                },
                0,
              ],
            },
          },
        },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ])
      .exec();

    const offerIdsTrendingNow: string[] = trendingNowJson.map((o) =>
      o._id.toString(),
    );
    const groupPurchaseTrendingNow =
      await this.groupPurchaseService.findAllUserOffer({
        offerIds: offerIdsTrendingNow,
      });
    const trendingNow = trendingNowJson.map((offer) => {
      const purchase = groupPurchaseTrendingNow.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer,
        id: offer._id.toString(),
        _id: offer._id.toString(),
        buyBy,
      };
    });

    // const sellingFastJson = await this.groupPurchaseService.findAllHome({});
    // const idsSelingFastIds = sellingFastJson.data.map(
    //   (purchase) => purchase.offerId,
    // );
    // const offerPurchases = await this.offerModel
    //   .find({ _id: { $in: idsSelingFastIds } })
    //   .sort({ createdAt: -1 })
    //   .skip(skip)
    //   .limit(limit)
    //   .lean()
    //   .exec();

    // sellingFast: offerPurchases.map((offerPurchase) => {
    //   const id = offerPurchase._id.toString();
    //   return { ...offerPurchase, id, _id: id };
    // }),

    const now = new Date();
    const in60Min = new Date(now.getTime() + 60 * 60 * 1000);

    query = {
      ...query,
      status: OfferStatusEnum.ACTIVE,
      expiresAt: {
        $gte: now,
        $lte: in60Min,
      },
    };
    const offersJsonEndingSoon = await this.offerModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const offerIdsEndingSoon: string[] = offersJsonEndingSoon.map((o) =>
      o._id.toString(),
    );
    const groupPurchaseEndingSoon =
      await this.groupPurchaseService.findAllUserOffer({
        offerIds: offerIdsEndingSoon,
      });
    const endingSoon = offersJsonEndingSoon.map((offer) => {
      const purchase = groupPurchaseEndingSoon.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer.toJSON(),
        buyBy,
      };
    });

    const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

    query = {
      ...query,
      status: OfferStatusEnum.ACTIVE,
      expiresAt: {
        $gte: now,
        $lte: fiveDaysAgo,
      },
    };
    const offersJsonNewIn = await this.offerModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const offerIdsNewIn: string[] = offersJsonNewIn.map((o) =>
      o._id.toString(),
    );
    const groupPurchaseNewIn = await this.groupPurchaseService.findAllUserOffer(
      {
        offerIds: offerIdsNewIn,
      },
    );
    const newIn = offersJsonNewIn.map((offer) => {
      const purchase = groupPurchaseNewIn.data.filter(
        (item) => item.offerId.toString() === offer._id.toString(),
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      return {
        ...offer.toJSON(),
        buyBy,
      };
    });

    return {
      data: {
        offers,
        newIn,
        brands,
        oneSizeLeft: lastSizeLeft,
        arrivingSoon, // coming soon
        endingSoon,
        itemsForYou,
        trendingNow,
      },
    };
  }

  handleStripeWebhook(rawBody, sig: any) {
    try {
      stripe.webhooks.constructEvent(
        rawBody,
        sig,
        'sk_test_51Pz922Jvyy6aJECQLPw6JS5dKvicSuKjcMzCFFFrO1YRaj7lskhlOU9w4B8Bp4wJpshvt48HaJ7SoNxhUlDM8BZq00Oq4zypuO',
      );
    } catch (err) {
      throw new BadRequestException(`Webhook Error: ${err.message}`);
    }

    // // Handle PaymentIntent successful
    // if (event.type === 'payment_intent.succeeded') {
    //   const intent = event.data.object as Stripe.PaymentIntent;
    //   const offerId = intent.metadata.offerId;
    //   // Update your Offer/Order status
    //   // await this.offersService.markOfferAsPaid(offerId, intent.id);
    // }

    return { data: { received: true } };
  }

  async findAllSearch({
    search,
    gender,
    status,
    page = 1,
    limit = 25,
    role,
  }: {
    search?: string;
    gender: string;
    status?: OfferStatusEnum;
    page?: number;
    limit?: number;
    role?: RoleEnum;
  }): Promise<ServiceResponseObject<any>> {
    // If the role is user, only return active offers
    if (role === RoleEnum.user) {
      status = OfferStatusEnum.ACTIVE;
    }

    const skip = (page - 1) * limit;
    let query = {};

    // If search is provided, add a query to the search
    if (search && search.length > 0) {
      query = {
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { brandName: { $regex: search, $options: 'i' } },
          { categoryName: { $regex: search, $options: 'i' } },
        ],
      };
    }
    const genderQuery = ['unisex'];
    genderQuery.push(gender);

    query = {
      ...query,
      ...(status && { status }),
      ...(gender && {
        gender: {
          $in: genderQuery,
        },
      }),
    };

    const [offers] = await Promise.all([
      this.offerModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.offerModel.countDocuments(query),
    ]);

    const offerIds: string[] = offers.map((o) => o._id.toString());
    const groupPurchase = await this.groupPurchaseService.findAllUserOffer({
      offerIds,
    });
    for (let i = 0; i < offers.length; i++) {
      const purchase = groupPurchase.data.filter(
        (item) => item.offerId === offers[i].id,
      );
      const buyBy: any[] = [];
      for (let j = 0; j < purchase.length; j++) {
        purchase[j].user.id =
          purchase[j].user.id || purchase[j].user._id.toString();
        delete purchase[j].user._id;
        buyBy.push(purchase[j].user);
      }
      offers[i] = {
        ...offers[i].toObject(),
        id: offers[i]._id.toString(),
        _id: offers[i]._id.toString(),
        buyBy,
      } as any;
    }

    const brandIds = Array.from(new Set(offers.map((o) => o.brandId)));
    const brands = await this.brandService.findAllByIds(brandIds);
    const categories = Array.from(
      offers
        .reduce((acc, offer) => {
          if (!acc.has(offer.categoryId)) {
            acc.set(offer.categoryId, {
              id: offer.categoryId,
              name: offer.categoryName,
            });
          }
          return acc;
        }, new Map())
        .values(),
    );

    return {
      data: { offers, brands: brands.data.map((b) => b.toJSON()), categories },
    };
  }
}
