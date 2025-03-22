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
  generateCreateOfferDto,
  generateCreateGroupPurchaseDto,
} from './utils/generateTestingData';
import { CATEGORIES } from '../src/v2/categories/consts';
import { OffersFactory } from '../src/v2/offers/offers.factory';
import { Offer } from '../src/v2/offers/offer.schema';
import { OfferStatusEnum } from '../src/v2/offers/types';
import { GroupPurchasesFactory } from '../src/v2/group-purchases/group-purchases.factory';
import { GroupPurchase } from '../src/v2/group-purchases/group-purchase.schema';
import { GroupPurchasesService } from '../src/v2/group-purchases/group-purchases.service';

describe('GroupPurchasesController (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUser: string;
  let authTokenUserId: string;
  let offer: Offer;
  let cleanupArray: GroupPurchase[] = [];
  let mongoConnection: Connection;
  let brand: Brand;
  let brandUsedInSearch: Brand;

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

    // Get auth token by logging in as user
    const loginUserResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/email/login')
      .send({
        email: TESTER_EMAIL,
        password: TESTER_PASSWORD,
      });

    authTokenUser = loginUserResponse.body.token;
    authTokenUserId = loginUserResponse.body.user.id;

    // Create a brand that will be used for testing
    brand = (await app.get(BrandsService).create(generateCreateBrandDto()))
      .data;
  });

  beforeEach(async () => {
    // Create an offer that will be used for testing
    offer = await app.get(OffersFactory).create({
      ...generateCreateOfferDto({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      }),
      status: OfferStatusEnum.ACTIVE,
      brandName: brand.name,
      categoryName: CATEGORIES.footwear_sneakers.name,
      availableSizes: {
        M: 1,
        L: 1,
        XL: 1,
      },
    });
  });

  afterEach(async () => {
    if (offer && offer.id) {
      await app.get(OffersFactory).deleteById(offer.id as Types.ObjectId);
    }

    if (cleanupArray && cleanupArray.length > 0) {
      try {
        const promises = cleanupArray.map((groupPurchase) =>
          app
            .get(GroupPurchasesFactory)
            .deleteById(groupPurchase.id as Types.ObjectId),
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
        const promises = cleanupArray.map((groupPurchase) =>
          app
            .get(GroupPurchasesFactory)
            .deleteById(groupPurchase.id as Types.ObjectId),
        );
        await Promise.all(promises);
      }

      // Delete the brand
      if (brand) {
        await app.get(BrandsService).deleteById(brand.id as Types.ObjectId);
      }

      // Delete the offer
      if (offer) {
        await app.get(OffersFactory).deleteById(offer.id as Types.ObjectId);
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

  describe.only('/group-purchases (GET) - Get Group Purchases', () => {
    const ENDPOINT = '/api/v2/group-purchases';

    it('should return 200 and get group purchases without pagination or limit', async () => {
      // create 25 group purchases
      for (let i = 0; i < 25; i++) {
        const groupPurchase = (
          await app.get(GroupPurchasesService).create({
            ...generateCreateGroupPurchaseDto({
              offerId: offer.id as Types.ObjectId,
              userId: authTokenUserId as unknown as Types.ObjectId,
            }),
          })
        ).data;
        cleanupArray.push(groupPurchase);
      }

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      console.log('response', response.body);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.length).toBe(25);
      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
    });

    it('should return 200 and get group purchases on page 2 and limit 5', async () => {
      // create 25 group purchases
      for (let i = 0; i < 25; i++) {
        const groupPurchase = (
          await app.get(GroupPurchasesService).create({
            ...generateCreateGroupPurchaseDto({
              offerId: offer.id as Types.ObjectId,
              userId: authTokenUserId as unknown as Types.ObjectId,
            }),
          })
        ).data;
        cleanupArray.push(groupPurchase);
      }

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({
          page: 2,
          limit: 5,
        })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.length).toBe(5);
      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(5);
    });

    it('should return 200 and get group purchases on page 1 and limit 3 and offerId', async () => {
      // create 25 group purchases
      for (let i = 0; i < 25; i++) {
        const groupPurchase = (
          await app.get(GroupPurchasesService).create({
            ...generateCreateGroupPurchaseDto({
              offerId: offer.id as Types.ObjectId,
              userId: authTokenUserId as unknown as Types.ObjectId,
            }),
          })
        ).data;
        cleanupArray.push(groupPurchase);
      }
      // create a group purchase with a user id that contains the word "test"
      const offerId = new Types.ObjectId();
      const groupPurchaseWithTest = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: offerId as Types.ObjectId,
            userId: 'testUserId' as unknown as Types.ObjectId,
          }),
        })
      ).data;

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({
          page: 1,
          limit: 3,
          offerId: offerId.toString(),
        })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.length).toBe(1);
      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(3);
      expect(response.body.data[0].id).toBe(groupPurchaseWithTest.id);
      expect(response.body.data[0].userId).toBe(groupPurchaseWithTest.userId);
      expect(response.body.data[0].offerId).toBe(groupPurchaseWithTest.offerId);
    });

    it('should return 200 and get group purchases on page 1 and limit 3 and userId', async () => {
      // create 25 group purchases
      for (let i = 0; i < 25; i++) {
        const groupPurchase = (
          await app.get(GroupPurchasesService).create({
            ...generateCreateGroupPurchaseDto({
              offerId: offer.id as Types.ObjectId,
              userId: authTokenUserId as unknown as Types.ObjectId,
            }),
          })
        ).data;
        cleanupArray.push(groupPurchase);
      }
      // create a group purchase with a user id that contains the word "test"
      const userId = new Types.ObjectId();
      const groupPurchaseWithTest = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: 'offerId' as unknown as Types.ObjectId,
            userId: userId as Types.ObjectId,
          }),
        })
      ).data;
      cleanupArray.push(groupPurchaseWithTest);

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({
          page: 1,
          limit: 3,
          userId: userId.toString(),
        })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.length).toBe(1);
      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(3);
      expect(response.body.data[0].id).toBe(groupPurchaseWithTest.id);
      expect(response.body.data[0].userId).toBe(groupPurchaseWithTest.userId);
      expect(response.body.data[0].offerId).toBe(groupPurchaseWithTest.offerId);
    });
  });

  describe.only('/group-purchases/:id (GET) - Get Group Purchase by Id', () => {
    const ENDPOINT = '/api/v2/group-purchases/:id';

    it('should return 404 if group purchase belongs to another user and role is user', async () => {
      const groupPurchase = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: offer.id as Types.ObjectId,
            userId: 'anotherUserId' as unknown as Types.ObjectId,
          }),
        })
      ).data;
      cleanupArray.push(groupPurchase);

      await request(app.getHttpServer())
        .get(ENDPOINT.replace(':id', groupPurchase.id))
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);
    });

    it('should return 404 and if group purchase is not found and user is admin', async () => {
      const groupPurchase = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: offer.id as Types.ObjectId,
            userId: authTokenUserId as unknown as Types.ObjectId,
          }),
        })
      ).data;
      cleanupArray.push(groupPurchase);

      await request(app.getHttpServer())
        .get(ENDPOINT.replace(':id', 'invalidId'))
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(404);
    });

    it('should return 200 and get group purchase by id and role is admin', async () => {
      const groupPurchase = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: offer.id as Types.ObjectId,
            userId: authTokenUserId as unknown as Types.ObjectId,
          }),
        })
      ).data;
      cleanupArray.push(groupPurchase);

      const response = await request(app.getHttpServer())
        .get(ENDPOINT.replace(':id', groupPurchase.id))
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(groupPurchase.id);
    });

    it('should return 200 and get group purchase by id if role is user', async () => {
      const groupPurchase = (
        await app.get(GroupPurchasesService).create({
          ...generateCreateGroupPurchaseDto({
            offerId: offer.id as Types.ObjectId,
            userId: authTokenUserId as unknown as Types.ObjectId,
          }),
        })
      ).data;
      cleanupArray.push(groupPurchase);

      const response = await request(app.getHttpServer())
        .get(ENDPOINT.replace(':id', groupPurchase.id))
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.data).toBeDefined();
      expect(response.body.data.id).toBe(groupPurchase.id);
    });
  });
});
