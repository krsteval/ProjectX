import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, VersioningType } from '@nestjs/common';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { Brand } from '../src/v2/brands/brand.schema';
import { BrandsService } from '../src/v2/brands/brands.service';
import { Connection, Types } from 'mongoose';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  TESTER_EMAIL,
  TESTER_PASSWORD,
} from './utils/constants';
import { getConnectionToken } from '@nestjs/mongoose';
import {
  generateCreateBrandDto,
  generateOfferPurchaseDto,
  generateCreateOfferDto,
} from './utils/generateTestingData';
import { CATEGORIES } from '../src/v2/categories/consts';
import { OffersService } from '../src/v2/offers/offers.service';
import { OffersFactory } from '../src/v2/offers/offers.factory';
import { Offer } from '../src/v2/offers/offer.schema';
import {
  AdminAllowedOfferStatusEnum,
  OfferStatusEnum,
} from '../src/v2/offers/types';
import { RoleEnum } from '../src/roles/roles.enum';
import { GroupPurchase } from '../src/v2/group-purchases/group-purchase.schema';
import { GroupPurchasesFactory } from '../src/v2/group-purchases/group-purchases.factory';

describe('OfferControllerV2 (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUserId: string;
  let authTokenUser: string;
  let cleanupArray: Offer[] = [];
  let mongoConnection: Connection;
  let brand: Brand;
  let brandUsedInSearch: Brand;
  let offer: Offer;
  let groupPurchase: GroupPurchase | null = null;

  // Increase Jest timeout for all tests in this suite
  jest.setTimeout(30000);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
    });
    await app.init();

    // Wait for MongoDB to connect
    mongoConnection = moduleFixture.get<Connection>(getConnectionToken());

    // Get auth token by logging in as admin
    const loginAdminResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/email/login')
      .send({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      });

    authTokenAdmin = loginAdminResponse.body.token;
    authTokenUserId = loginAdminResponse.body.user.id;

    // Get auth token by logging in as user
    const loginUserResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/email/login')
      .send({
        email: TESTER_EMAIL,
        password: TESTER_PASSWORD,
      });

    authTokenUser = loginUserResponse.body.token;

    // Create a brand that will be used for testing
    brand = (await app.get(BrandsService).create(generateCreateBrandDto()))
      .data;
    brandUsedInSearch = (
      await app
        .get(BrandsService)
        .create({ ...generateCreateBrandDto(), name: 'Find me offers.e2e' })
    ).data;
  });

  beforeEach(async () => {
    // Create an offer that will be used for testing (update)
    offer = (
      await app.get(OffersService).create(
        generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
      )
    ).data;
    cleanupArray.push(offer);
  });

  afterEach(async () => {
    if (cleanupArray && cleanupArray.length > 0) {
      try {
        const promises = cleanupArray.map((offer) =>
          app.get(OffersFactory).deleteById(offer.id as Types.ObjectId),
        );
        await Promise.all(promises);
        cleanupArray = [];
      } catch (error) {
        console.error('Cleanup failed:', error);
      }
    }
  });

  afterAll(async () => {
    try {
      // Ensure all cleanup is done
      if (cleanupArray.length > 0) {
        const promises = cleanupArray.map((offer) =>
          app.get(OffersFactory).deleteById(offer.id as Types.ObjectId),
        );
        await Promise.all(promises);
      }

      // Delete the brand
      if (brand) {
        await app.get(BrandsService).deleteById(brand.id as Types.ObjectId);
      }
      if (brandUsedInSearch) {
        await app
          .get(BrandsService)
          .deleteById(brandUsedInSearch.id as Types.ObjectId);
      }
      if (groupPurchase) {
        await app
          .get(GroupPurchasesFactory)
          .deleteById(groupPurchase.id as Types.ObjectId);
      }

      // Close mongoose connection first
      await mongoConnection.close();

      // Close the application
      await app.close();

      // Add a small delay to ensure all connections are closed
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error('AfterAll cleanup failed:', error);
    }
  });

  describe('/offers (POST) - Create Offer', () => {
    it('should return 400 if offer data is not valid', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        name: undefined,
        description: undefined,
        gender: 'invalid',
        season: 'invalid',
        sizes: [],
        images: ['invalid'],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'name should not be empty',
        'name must be a string',
        'description should not be empty',
        'description must be a string',
        'gender must be one of the following values: male, female, unisex',
        'season must be one of the following values: spring_summer, fall_winter',
        'sizes must contain at least 1 elements',
        'each value in images must be a URL address',
      ]);
    });

    it('should return 400 if availableSizes is an array', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        availableSizes: [],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'availableSizes must be an object',
      ]);
    });

    it('should return 400 if availableSizes is not an object with string keys and number values', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        availableSizes: {
          S: 'invalid',
          M: 'invalid',
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'each value in availableSizes must be a number',
      ]);
    });

    it('should return 400 if availableSizes is an object with all sizes having quantity 0', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        availableSizes: {
          S: 0,
          M: 0,
          L: 0,
        },
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'at least one size must have quantity > 0',
      ]);
    });

    it('should return 400 if startsAt and expiresAt are not valid ISO 8601 date strings', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        expiresAt: undefined,
        startsAt: undefined,
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'expiresAt must be in the future',
        'expiresAt must be a valid ISO 8601 date string',
        'startsAt must be a valid ISO 8601 date string',
      ]);
    });

    it('should return 400 if expiresAt is in the past', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidOfferData = {
        ...offerData,
        expiresAt: new Date(Date.now() - 100000).toISOString(),
        startsAt: new Date(Date.now() - 100000).toISOString(),
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'expiresAt must be in the future',
      ]);
    });

    it('should return 404 if brand id is not valid', async () => {
      const offerData = generateCreateOfferDto({
        brandId: new Types.ObjectId(),
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(offerData)
        .expect(400);

      expect(response.body.message).toEqual(['invalid brand']);
    });

    it('should return 400 if category id is not valid', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: 'invalid',
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(offerData)
        .expect(400);

      expect(response.body.message).toEqual(['invalid category']);
    });

    it('should return 201 and create a new offer', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(offerData)
        .expect(201);

      const createdOffer = response.body.data;
      cleanupArray.push(createdOffer);

      expect(createdOffer.id).toBeDefined();
      expect(createdOffer.name).toBe(offerData.name);
      expect(createdOffer.description).toBe(offerData.description);
      expect(createdOffer.categoryId).toBe(offerData.categoryId);
      expect(createdOffer.categoryName).toBeDefined();
      expect(createdOffer.brandId).toBe(offerData.brandId);
      expect(createdOffer.brandName).toBeDefined();
      expect(createdOffer.gender).toBe(offerData.gender);
      expect(createdOffer.season).toBe(offerData.season);
      expect(createdOffer.baseColor).toBe(offerData.baseColor);
      expect(createdOffer.sizes).toEqual(offerData.sizes);
      expect(createdOffer.images).toEqual(offerData.images);
      expect(createdOffer.retailPrice).toBe(offerData.retailPrice);
      expect(createdOffer.price).toBe(offerData.price);
      expect(createdOffer.startsAt).toBe(offerData.startsAt);
      expect(createdOffer.expiresAt).toBe(offerData.expiresAt);
      expect(createdOffer.status).toBe(OfferStatusEnum.UPCOMING);
      expect(createdOffer.availableSizes).toEqual(
        Object.entries(offerData.availableSizes).map(([size, quantity]) => ({
          size,
          quantity: Number(quantity),
        })),
      );
    });

    it('should return 409 when creating an offer with the same name', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdOffer = (await app.get(OffersService).create(offerData))
        .data;
      cleanupArray.push(createdOffer);

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(offerData)
        .expect(409);

      expect(response.body.message).toEqual(['offer is active or upcoming']);
    });

    it('should return 401 when creating offer without auth token', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      await request(app.getHttpServer())
        .post('/api/v2/offers')
        .send(offerData)
        .expect(401);
    });

    it('should return 403 when creating offer with user auth token', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(offerData)
        .expect(403);

      expect(response.body.message).toBe('Forbidden resource');
      expect(response.body.error).toBe('Forbidden');
    });
  });

  describe('/offers/:id (PATCH) - Update Offer', () => {
    it('should return 404 if offer id is not valid', async () => {
      const invalidId = 'invalid';
      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${invalidId}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 404 if offer with id is not found', async () => {
      const invalidId = new Types.ObjectId();
      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${invalidId}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 400 if no updates are provided', async () => {
      const updates = {};

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${offer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(400);

      expect(response.body.message).toEqual([
        'at least one of expiresAt, startsAt and status must be provided',
      ]);
    });

    it('should return 409 if offer is expired and update status is active', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() - 100000).toISOString(),
        startsAt: new Date(Date.now() - 100000).toISOString(),
        status: OfferStatusEnum.EXPIRED,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(409);

      expect(response.body.message).toEqual([
        'cannot update offer that is not upcoming or active',
      ]);
    });

    it('should return 409 if offer is canceled and update status is active', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() - 100000).toISOString(),
        startsAt: new Date(Date.now() - 100000).toISOString(),
        status: OfferStatusEnum.CANCELED,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(409);

      expect(response.body.message).toEqual([
        'cannot update offer that is not upcoming or active',
      ]);
    });

    it('should return 409 if offer is completed and update status is active', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() - 100000).toISOString(),
        startsAt: new Date(Date.now() - 100000).toISOString(),
        status: OfferStatusEnum.COMPLETED,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(409);

      expect(response.body.message).toEqual([
        'cannot update offer that is not upcoming or active',
      ]);
    });

    it('should return 409 if offer is upcoming and update status is completed', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: new Date(Date.now() + 100000).toISOString(),
        status: OfferStatusEnum.UPCOMING,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.COMPLETED,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(409);

      expect(response.body.message).toEqual([
        'cannot mark as completed an upcoming offer',
      ]);
    });

    it('should return 400 if offer is upcoming and update status is expired', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: new Date(Date.now() + 100000).toISOString(),
        status: OfferStatusEnum.UPCOMING,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: OfferStatusEnum.EXPIRED,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(400);

      expect(response.body.message).toEqual([
        'status must be a completed, canceled or active',
      ]);
    });

    it('should return 409 if offer is active and update status is active', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: new Date(Date.now() + 100000).toISOString(),
        status: OfferStatusEnum.ACTIVE,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(409);

      expect(response.body.message).toEqual([
        'cannot mark as active an active offer',
      ]);
    });

    it('should return 200 if offer is upcoming and update status is active', async () => {
      const oldStartsAt = new Date(Date.now() - 10000);

      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: oldStartsAt.toISOString(),
        status: OfferStatusEnum.UPCOMING,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        status: AdminAllowedOfferStatusEnum.ACTIVE,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(200);

      expect(response.body.data.status).toBe(OfferStatusEnum.ACTIVE);
      // startsAt should be updated to the current date
      expect(response.body.data.startsAt).not.toBe(oldStartsAt.toISOString());
    });

    it('should return 200 if offer is upcoming and expiresAt and startsAt are updated', async () => {
      const newExpiresAt = new Date(Date.now() + 300000).toISOString();
      const newStartsAt = new Date(Date.now() + 200000).toISOString();

      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: new Date(Date.now() + 100000).toISOString(),
        status: OfferStatusEnum.UPCOMING,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        expiresAt: newExpiresAt,
        startsAt: newStartsAt,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(200);

      expect(response.body.data.status).toBe(OfferStatusEnum.UPCOMING);
      expect(response.body.data.expiresAt).toBe(newExpiresAt);
      expect(response.body.data.startsAt).toBe(newStartsAt);
    });

    it('should return 200 if offer is active and expiresAt is updated', async () => {
      const newExpiresAt = new Date(Date.now() + 300000).toISOString();
      const newStartsAt = new Date(Date.now() + 200000).toISOString();

      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        brandName: brand.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
        expiresAt: new Date(Date.now() + 100000).toISOString(),
        startsAt: new Date(Date.now() + 100000).toISOString(),
        status: OfferStatusEnum.ACTIVE,
      };

      const expiredOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(expiredOffer);

      const updates = {
        expiresAt: newExpiresAt,
        startsAt: newStartsAt,
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v2/offers/${expiredOffer.id}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(updates)
        .expect(200);

      expect(response.body.data.status).toBe(OfferStatusEnum.ACTIVE);
      // expiresAt should be updated for active offers
      expect(response.body.data.expiresAt).toBe(newExpiresAt);
      // startsAt should not be updated for active offers
      expect(response.body.data.startsAt).not.toBe(newStartsAt);
    });
  });

  describe('/offers (GET) - Get Offers', () => {
    it('should return 200 and return all offers without query params (default page & limit)', async () => {
      const offersDataArray = Array.from({ length: 30 }, () =>
        generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
      );

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = (await app.get(OffersService).create(offerData)).data;

          // Push the product to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({})
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(30);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(25);
    });

    it('should return 200 and return all offers on page 2 with limit 10', async () => {
      const offersDataArray = Array.from({ length: 25 }, () =>
        generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
      );

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = (await app.get(OffersService).create(offerData)).data;

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ page: 3, limit: 5 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(3);
      expect(response.body.meta.limit).toBe(5);
      expect(response.body.data.length).toBe(5);
    });

    it('should return 200 and return empty array if page is out of bounds', async () => {
      const offersDataArray = Array.from({ length: 25 }, () =>
        generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
      );

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = (await app.get(OffersService).create(offerData)).data;

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ page: 100, limit: 10 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offers = response.body.data;

      expect(offers.length).toBe(0);
      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(100);
      expect(response.body.meta.limit).toBe(10);
    });

    it('should return 200 and return all offers that partially match the name', async () => {
      const offerData1 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerName = 'Find me';

      const offer1 = (
        await app.get(OffersService).create({ ...offerData1, name: offerName })
      ).data;
      const offer2 = (await app.get(OffersService).create(offerData2)).data;

      // Push the products to the cleanup array
      cleanupArray.push(offer1, offer2);

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ search: offerName.toLowerCase().slice(0, 3) })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offers = response.body.data;

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(offers[0].id).toBe(offer1.id);
      expect(offers[0].name).toBe(offer1.name);
    });

    it('should return 200 and return all offers that fully match the name', async () => {
      const offerData1 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerName = 'Find me';

      const offer1 = (
        await app.get(OffersService).create({ ...offerData1, name: offerName })
      ).data;
      const offer2 = (await app.get(OffersService).create(offerData2)).data;

      // Push the products to the cleanup array
      cleanupArray.push(offer1, offer2);

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ search: offerName })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offers = response.body.data;

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(offers[0].id).toBe(offer1.id);
      expect(offers[0].name).toBe(offer1.name);
    });

    it('should return 200 and return all offers that partially match the brand name', async () => {
      const offerData1 = generateCreateOfferDto({
        brandId: brandUsedInSearch.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const partialSearch = brandUsedInSearch.name.toLowerCase().slice(0, 3);

      const offer1 = (await app.get(OffersService).create(offerData1)).data;
      const offer2 = (await app.get(OffersService).create(offerData2)).data;

      // Push the products to the cleanup array
      cleanupArray.push(offer1, offer2);

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ search: partialSearch })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offers = response.body.data;

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(offers[0].id).toBe(offer1.id);
      expect(offers[0].name).toBe(offer1.name);
      expect(offers[0].brandName).toBe(brandUsedInSearch.name);
    });

    it('should return 200 and return all offers that fully match the brand name', async () => {
      const offerData1 = generateCreateOfferDto({
        brandId: brandUsedInSearch.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const brandName = brandUsedInSearch.name;

      const offer1 = (await app.get(OffersService).create(offerData1)).data;
      const offer2 = (await app.get(OffersService).create(offerData2)).data;

      // Push the brand and products to the cleanup array
      cleanupArray.push(offer1, offer2);

      const response = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ search: brandName })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offers = response.body.data;

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(offers[0].id).toBe(offer1.id);
      expect(offers[0].name).toBe(offer1.name);
      expect(offers[0].brandName).toBe(brandName);
    });
  });

  describe('/offers/:id (GET) - Get Offer by Id', () => {
    it('should return 200 and get offer by id for admin role', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdOffer = (await app.get(OffersService).create(offerData))
        .data;
      cleanupArray.push(createdOffer);

      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${createdOffer.id}`)
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      const offer = response.body.data;

      expect(offer.id).toBe(createdOffer.id);
      expect(offer.name).toBe(createdOffer.name);
      expect(offer.description).toBe(createdOffer.description);
      expect(offer.categoryId).toBe(createdOffer.categoryId);
      expect(offer.brandId).toBe(createdOffer.brandId);
      expect(offer.brandName).toBe(createdOffer.brandName);
      expect(offer.gender).toBe(createdOffer.gender);
      expect(offer.season).toBe(createdOffer.season);
      expect(offer.baseColor).toBe(createdOffer.baseColor);
      expect(offer.sizes).toEqual(createdOffer.sizes);
      expect(offer.images).toEqual(createdOffer.images);
      expect(offer.retailPrice).toBe(createdOffer.retailPrice);
      expect(offer.price).toBe(createdOffer.price);
      expect(offer.startsAt).toBe(createdOffer.startsAt.toISOString());
      expect(offer.expiresAt).toBe(createdOffer.expiresAt.toISOString());
      expect(offer.status).toBe(createdOffer.status);
    });

    it('should return 404 when offer is not active for user role', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdOffer = (await app.get(OffersService).create(offerData))
        .data;
      cleanupArray.push(createdOffer);

      // User should not be able to see upcoming offers
      expect(createdOffer.status).toBe(OfferStatusEnum.UPCOMING);

      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${createdOffer.id}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 200 when offer is active for user role', async () => {
      const offerData = {
        ...generateCreateOfferDto({
          brandId: brand.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
        }),
        status: OfferStatusEnum.ACTIVE,
        categoryName: CATEGORIES.footwear_sneakers.name,
        brandName: brand.name,
      };

      const createdOffer = await app.get(OffersFactory).create(offerData);
      cleanupArray.push(createdOffer);

      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${createdOffer.id}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      const offer = response.body.data;

      expect(offer.id).toBe(createdOffer.id);
      expect(offer.name).toBe(createdOffer.name);
      expect(offer.description).toBe(createdOffer.description);
      expect(offer.categoryId).toBe(createdOffer.categoryId);
      expect(offer.brandId).toBe(createdOffer.brandId);
      expect(offer.brandName).toBe(createdOffer.brandName);
      expect(offer.gender).toBe(createdOffer.gender);
      expect(offer.season).toBe(createdOffer.season);
      expect(offer.baseColor).toBe(createdOffer.baseColor);
      expect(offer.sizes).toEqual(createdOffer.sizes);
      expect(offer.images).toEqual(createdOffer.images);
      expect(offer.retailPrice).toBe(createdOffer.retailPrice);
      expect(offer.price).toBe(createdOffer.price);
      expect(offer.startsAt).toBe(createdOffer.startsAt.toISOString());
      expect(offer.expiresAt).toBe(createdOffer.expiresAt.toISOString());
      expect(offer.status).toBe(createdOffer.status);
    });

    it('should return 404 when id is not a valid mongo object id for admin role', async () => {
      const invalidId = '123';
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 404 when id is not a valid mongo object id for user role', async () => {
      const invalidId = '123';
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 404 when offer is not found for admin role', async () => {
      const invalidId = new Types.ObjectId();
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 404 when offer is not found for user role', async () => {
      const invalidId = new Types.ObjectId();
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);

      expect(response.body.message).toEqual(['offer not found']);
    });

    it('should return 401 when getting offer without auth token', async () => {
      const offerData = generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdOffer = (await app.get(OffersService).create(offerData))
        .data;
      cleanupArray.push(createdOffer);

      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${createdOffer.id}`)
        .expect(401);

      expect(response.body.message).toBe('Unauthorized');
    });
  });

  describe('/offers/:id/purchases (POST) - Create Purchase', () => {
    it('should return 400 if group purchase shipping info is not valid', async () => {
      const groupPurchaseData = generateOfferPurchaseDto();
      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;

      const invalidOfferData = {
        ...groupPurchaseData,
        shippingName: undefined,
        shippingEmail: undefined,
        shippingAddress: undefined,
        shippingCity: undefined,
        shippingState: undefined,
        shippingCountry: undefined,
        shippingZip: undefined,
      };

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'shippingName must be a string',
        'shippingName should not be empty',
        'shippingEmail must be an email',
        'shippingAddress must be a string',
        'shippingAddress should not be empty',
        'shippingCity must be a string',
        'shippingCity should not be empty',
        'shippingState must be a string',
        'shippingState should not be empty',
        'shippingCountry must be a string',
        'shippingCountry should not be empty',
        'shippingZip must be a string',
        'shippingZip should not be empty',
      ]);
    });

    it('should return 400 if group purchase billing info is not valid', async () => {
      const groupPurchaseData = generateOfferPurchaseDto();
      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;
      const invalidOfferData = {
        ...groupPurchaseData,
        billingName: undefined,
        billingEmail: undefined,
        billingAddress: undefined,
        billingCity: undefined,
        billingState: undefined,
        billingCountry: undefined,
        billingZip: undefined,
      };

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(invalidOfferData)
        .expect(400);

      expect(response.body.message).toEqual([
        'billingName must be a string',
        'billingName should not be empty',
        'billingEmail must be an email',
        'billingAddress must be a string',
        'billingAddress should not be empty',
        'billingCity must be a string',
        'billingCity should not be empty',
        'billingState must be a string',
        'billingState should not be empty',
        'billingCountry must be a string',
        'billingCountry should not be empty',
        'billingZip must be a string',
        'billingZip should not be empty',
      ]);
    });

    it('should return 400 if offerId is not valid mongo object id', async () => {
      const groupPurchaseData = generateOfferPurchaseDto();
      const invalidEndpoint = `/api/v2/offers/invalid/purchases`;

      const response = await request(app.getHttpServer())
        .post(invalidEndpoint)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(400);

      expect(response.body.message).toEqual(['invalid offer id']);
    });

    it('should return 422 if offer does not exist', async () => {
      const groupPurchaseData = generateOfferPurchaseDto();
      const invalidOfferId = new Types.ObjectId();
      const invalidEndpoint = `/api/v2/offers/${invalidOfferId}/purchases`;

      const response = await request(app.getHttpServer())
        .post(invalidEndpoint)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(422);

      expect(response.body.message).toEqual(['offer is not active']);
    });

    it('should return 422 if offer is upcoming', async () => {
      // Set the offer to upcoming
      offer.status = OfferStatusEnum.UPCOMING;
      await offer.save();

      const groupPurchaseData = generateOfferPurchaseDto();
      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(422);

      expect(response.body.message).toEqual(['offer is not active']);
    });

    it('should return 409 if size is invalid', async () => {
      // Set the offer to active
      offer.status = OfferStatusEnum.ACTIVE;
      await offer.save();

      const groupPurchaseData = {
        ...generateOfferPurchaseDto(),
        size: 'invalid',
      };

      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(409);

      expect(response.body.message).toEqual([
        'insufficient stock for selected size',
      ]);
    });

    it('should return 409 if size is not available', async () => {
      // Set the offer to active
      offer.status = OfferStatusEnum.ACTIVE;
      // Set the size to 0
      offer.availableSizes = {
        M: 0,
      };
      await offer.save();

      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;
      const groupPurchaseData = {
        ...generateOfferPurchaseDto(),
        size: 'M',
      };

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(409);

      expect(response.body.message).toEqual([
        'insufficient stock for selected size',
      ]);
    });

    it('should return 201 if group purchase is created successfully', async () => {
      // Set the size to 0
      offer.status = OfferStatusEnum.ACTIVE;
      offer.availableSizes = {
        M: 1,
      };
      await offer.save();

      const ENDPOINT = `/api/v2/offers/${offer.id}/purchases`;

      // Create a group purchase for size M
      const groupPurchaseData = {
        ...generateOfferPurchaseDto(),
        size: 'M',
      };

      const availableSizeQuantity =
        offer.availableSizes[groupPurchaseData.size];

      const response = await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(groupPurchaseData)
        .expect(201);

      groupPurchase = response.body.data as GroupPurchase;

      expect(groupPurchase.id).toBeDefined();
      expect(groupPurchase.offerId).toBe(offer.id);
      expect(groupPurchase.userId).toBe(authTokenUserId);
      expect(groupPurchase.size).toBe(groupPurchaseData.size);
      expect(groupPurchase.price).toBe(offer.price);

      // Check that the offer stock has been updated
      const updatedOffer = (
        await app
          .get(OffersService)
          .findOne({ id: offer.id, role: RoleEnum.user })
      ).data;
      expect(updatedOffer.availableSizes[groupPurchaseData.size]).toBe(
        availableSizeQuantity - 1,
      );
    });
  });

  // CRON JOB: handleOfferStatus
  describe('CRON JOB: handleOfferStatus', () => {
    it('should update offer from upcoming to active', async () => {
      // Create 30 offers with upcoming status
      const offersDataArray = Array.from({ length: 30 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
          }),
          status: OfferStatusEnum.UPCOMING,
          categoryName: CATEGORIES.footwear_sneakers.name,
          brandName: brand.name,
        };
        return offerData;
      });

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      // Before cron job, there should be 0 offers with active status
      const responseBeforeCron = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ status: OfferStatusEnum.ACTIVE })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(responseBeforeCron.body.data.length).toBe(0);
      expect(responseBeforeCron.body.meta.total).toBe(0);
      expect(responseBeforeCron.body.meta.page).toBe(1);
      expect(responseBeforeCron.body.meta.limit).toBe(25);

      // RUN CRON JOB
      await app.get(OffersService).handleOfferStatusCron();

      // After cron job, there should be 25 offers with active status
      const responseAfterCron = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ status: OfferStatusEnum.ACTIVE })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(responseAfterCron.body.data.length).toBe(25);
      expect(responseAfterCron.body.meta.total).toBe(30);
      expect(responseAfterCron.body.meta.page).toBe(1);
      expect(responseAfterCron.body.meta.limit).toBe(25);
    });

    it('should update offer from upcoming to expired', async () => {
      // Create 30 offers with upcoming status
      const offersDataArray = Array.from({ length: 30 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2), // 2 days from now
            expiresAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
          }),
          status: OfferStatusEnum.ACTIVE,
          categoryName: CATEGORIES.footwear_sneakers.name,
          brandName: brand.name,
        };
        return offerData;
      });

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );
      // Before cron job, there should be 0 offers with expired status
      const responseBeforeCron = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ status: OfferStatusEnum.EXPIRED })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(responseBeforeCron.body.data.length).toBe(0);
      expect(responseBeforeCron.body.meta.total).toBe(0);
      expect(responseBeforeCron.body.meta.page).toBe(1);
      expect(responseBeforeCron.body.meta.limit).toBe(25);

      // RUN CRON JOB
      await app.get(OffersService).handleOfferStatusCron();

      // After cron job, there should be 30 offers with expired status
      const responseAfterCron = await request(app.getHttpServer())
        .get('/api/v2/offers')
        .query({ status: OfferStatusEnum.EXPIRED })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(responseAfterCron.body.data.length).toBe(25);
      expect(responseAfterCron.body.meta.total).toBe(30);
      expect(responseAfterCron.body.meta.page).toBe(1);
      expect(responseAfterCron.body.meta.limit).toBe(25);
    });
  });
});
