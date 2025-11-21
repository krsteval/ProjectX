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
} from './utils/generateTestingData';
import { CATEGORIES } from '../src/v2/categories/consts';
import { Offer } from '../src/v2/offers/offer.schema';
import { OffersFactory } from '../src/v2/offers/offers.factory';
import { OfferStatusEnum } from '../src/v2/offers/types';

describe('FiltersControllerV2 (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUser: string;
  let cleanupArray: Offer[] = [];
  let mongoConnection: Connection;
  let brand1: Brand;
  let brand2: Brand;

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

    // Create brands that will be used for testing
    brand1 = (await app.get(BrandsService).create(generateCreateBrandDto())).data;
    brand2 = (await app.get(BrandsService).create(generateCreateBrandDto())).data;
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
      if (brand1) {
        await app.get(BrandsService).deleteById(brand1.id as Types.ObjectId);
      }
      if (brand1) {
        await app.get(BrandsService).deleteById(brand2.id as Types.ObjectId);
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

  describe('/offers/filters/brands (GET) - Get Brands for Active Offers', () => {
    const ENDPOINT = '/api/v2/offers/filters/brands';

    it('should return 200 and return all active brands without query params (default page & limit)', async () => {
      const offersDataArray = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
      }));

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({})
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(1);
      // Check if the brand name is in the response
      expect(response.body.data[0]).toEqual({
        id: brand1.id,
        name: brand1.name,
      });
    });

    it('should return 200 and return all brands for a given category', async () => {
      // Create 30 offers for brand1 with category footwear_boots
      const offersDataArray1 = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_boots.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_boots.name,
      }));

      // Create 30 offers for brand2 with category footwear_sneakers
      const offersDataArray2 = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand2.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand2.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
      }));

      const offersDataArray = [...offersDataArray1, ...offersDataArray2];

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ category: CATEGORIES.footwear_boots.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(1);
      // Check if the brand name and id match the expected values
      expect(response.body.data[0]).toEqual({
        id: brand1.id,
        name: brand1.name,
      });
    });

    it('should return 200 and return empty array if no active brands are found for a given category', async () => {
      const offersDataArray = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_boots.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_boots.name,
      }));
      const invalidCategory = 'invalidCategory';

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ category: invalidCategory })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(0);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(0);
    });

    it('should return 200 and return all active offer brands on page 2 with limit 10', async () => {
      // Create 25 offers all with different brands with category footwear_sneakers
      const offersDataArray = Array.from({ length: 25 }, () => {
        const brandData = {
          ...generateCreateBrandDto(),
          id: new Types.ObjectId(),
        };

        const offerData = {
          ...generateCreateOfferDto({
            brandId: brandData.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brandData.name,
          categoryName: CATEGORIES.footwear_sneakers.name,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 2, limit: 10 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(10);
      expect(response.body.data.length).toBe(10);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return all active offer brands on page 3 with limit 10', async () => {
      // Create 25 offers all with different brands with category footwear_sneakers
      const offersDataArray = Array.from({ length: 25 }, () => {
        const brandData = {
          ...generateCreateBrandDto(),
          id: new Types.ObjectId(),
        };

        const offerData = {
          ...generateCreateOfferDto({
            brandId: brandData.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brandData.name,
          categoryName: CATEGORIES.footwear_sneakers.name,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 3, limit: 10 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(3);
      expect(response.body.meta.limit).toBe(10);
      expect(response.body.data.length).toBe(5);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return all brands for a given category on page 2 with limit 7', async () => {
      // Create 25 offers all with different brands with category footwear_sneakers
      const offersDataArray = Array.from({ length: 25 }, () => {
        const brandData = {
          ...generateCreateBrandDto(),
          id: new Types.ObjectId(),
        };

        const offerData = {
          ...generateCreateOfferDto({
            brandId: brandData.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brandData.name,
          categoryName: CATEGORIES.footwear_sneakers.name,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 2, limit: 7 })
        .query({ category: CATEGORIES.footwear_sneakers.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(7);
      expect(response.body.data.length).toBe(7);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return empty array if page is out of bounds', async () => {
      // Create 25 offers all with different brands with category footwear_sneakers
      const offersDataArray = Array.from({ length: 25 }, () => {
        const brandData = {
          ...generateCreateBrandDto(),
          id: new Types.ObjectId(),
        };

        const offerData = {
          ...generateCreateOfferDto({
            brandId: brandData.id as Types.ObjectId,
            categoryId: CATEGORIES.footwear_sneakers.id,
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brandData.name,
          categoryName: CATEGORIES.footwear_sneakers.name,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 1000, limit: 7 })
        .query({ category: CATEGORIES.footwear_sneakers.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(1000);
      expect(response.body.meta.limit).toBe(7);
      expect(response.body.data.length).toBe(0);
      expect(response.body.data).toEqual([]);
    });
  });

  describe('/offers/filters/categories (GET) - Get Categories for Active Offers', () => {
    const ENDPOINT = '/api/v2/offers/filters/categories';

    it('should return 200 and return all active categories without query params (default page & limit)', async () => {
      const offersDataArray = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_sneakers.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_sneakers.name,
      }));

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({})
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(1);
      // Check if the brand name is in the response
      expect(response.body.data[0]).toEqual({
        id: CATEGORIES.footwear_sneakers.id,
        name: CATEGORIES.footwear_sneakers.name,
      });
    });

    it('should return 200 and return all active categories for a given brand', async () => {
      // Create 30 offers for brand1 with category footwear_boots
      const offersDataArray1 = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_boots.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_boots.name,
      }));

      // Create 15 offers for brand2 with category accessories_hats
      const offersDataArray2 = Array.from({ length: 15 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand2.id as Types.ObjectId,
          categoryId: CATEGORIES.accessories_hats.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand2.name,
        categoryName: CATEGORIES.accessories_hats.name,
      }));

      const offersDataArray = [...offersDataArray1, ...offersDataArray2];

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ brand: brand2.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(1);
      // each item should contain the following fields
      expect(response.body.data[0]).toEqual({
        id: CATEGORIES.accessories_hats.id,
        name: CATEGORIES.accessories_hats.name,
      });
    });

    it('should return 200 and return empty array if no active categories are found for a given brand', async () => {
      const offersDataArray = Array.from({ length: 30 }, () => ({
        ...generateCreateOfferDto({
          brandId: brand1.id as Types.ObjectId,
          categoryId: CATEGORIES.footwear_boots.id,
          startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
        }),
        status: OfferStatusEnum.ACTIVE,
        brandName: brand1.name,
        categoryName: CATEGORIES.footwear_boots.name,
      }));
      const invalidBrand = 'invalidBrand';

      await Promise.all(
        offersDataArray.map(async (offerData) => {
          const offer = await app.get(OffersFactory).create(offerData);

          // Push the offer to the cleanup array
          cleanupArray.push(offer);
          return offer;
        }),
      );

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ brand: invalidBrand })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(0);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);
      expect(response.body.data.length).toBe(0);
    });

    it('should return 200 and return all active categories on page 2 with limit 10', async () => {
      // Create 25 offers all with different categories with brand1
      const offersDataArray = Array.from({ length: 25 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand1.id as Types.ObjectId,
            categoryId: String(new Types.ObjectId()),
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brand1.name,
          categoryName: `E2E:Category: ${String(new Types.ObjectId())}`,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 2, limit: 10 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(10);
      expect(response.body.data.length).toBe(10);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return all active offer brands on page 3 with limit 10', async () => {
      // Create 25 offers all with different categories with brand1
      const offersDataArray = Array.from({ length: 25 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand1.id as Types.ObjectId,
            categoryId: String(new Types.ObjectId()),
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brand1.name,
          categoryName: `E2E:Category: ${String(new Types.ObjectId())}`,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 3, limit: 10 })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(3);
      expect(response.body.meta.limit).toBe(10);
      expect(response.body.data.length).toBe(5);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return all categories for a given brand on page 2 with limit 7', async () => {
      // Create 25 offers all with different categories with brand1
      const offersDataArray = Array.from({ length: 25 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand1.id as Types.ObjectId,
            categoryId: String(new Types.ObjectId()),
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brand1.name,
          categoryName: `E2E:Category: ${String(new Types.ObjectId())}`,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 2, limit: 7 })
        .query({ brand: brand1.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(7);
      expect(response.body.data.length).toBe(7);

      // each item should contain the following fields
      response.body.data.forEach((item) => {
        expect(item).toHaveProperty('id');
        expect(item).toHaveProperty('name');
      });
    });

    it('should return 200 and return empty array if page is out of bounds', async () => {
      // Create 25 offers all with different categories with brand1
      const offersDataArray = Array.from({ length: 25 }, () => {
        const offerData = {
          ...generateCreateOfferDto({
            brandId: brand1.id as Types.ObjectId,
            categoryId: String(new Types.ObjectId()),
            startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
          }),
          status: OfferStatusEnum.ACTIVE,
          brandName: brand1.name,
          categoryName: `E2E:Category: ${String(new Types.ObjectId())}`,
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

      const response = await request(app.getHttpServer())
        .get(ENDPOINT)
        .query({ page: 1000, limit: 7 })
        .query({ category: CATEGORIES.footwear_sneakers.name })
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(1000);
      expect(response.body.meta.limit).toBe(7);
      expect(response.body.data.length).toBe(0);
      expect(response.body.data).toEqual([]);
    });
  });
});
