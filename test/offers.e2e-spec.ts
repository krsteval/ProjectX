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
  generateBrandData,
  generateOfferData,
} from './utils/generateTestingData';
import { CATEGORIES } from '../src/v2/categories/consts';
import { OffersService } from '../src/v2/offers/offers.service';
import { Offer } from '../src/v2/offers/offer.schema';

describe('OfferControllerV2 (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUser: string;
  let cleanupArray: Offer[] = [];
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

    // Create a brand that will be used for testing
    brand = (await app.get(BrandsService).create(generateBrandData())).data;
    brandUsedInSearch = (
      await app
        .get(BrandsService)
        .create({ ...generateBrandData(), name: 'Find me' })
    ).data;
  });

  afterEach(async () => {
    if (cleanupArray && cleanupArray.length > 0) {
      try {
        const promises = cleanupArray.map((offer) =>
          app.get(OffersService).deleteById(offer.id as Types.ObjectId),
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
          app.get(OffersService).deleteById(offer.id as Types.ObjectId),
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
      const offerData = generateOfferData({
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

    it('should return 400 if startsAt and expiresAt are not valid', async () => {
      const offerData = generateOfferData({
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
        'expiresAt must be a valid ISO 8601 date string',
        'startsAt must be a valid ISO 8601 date string',
      ]);
    });

    it('should return 404 if brand id is not valid', async () => {
      const offerData = generateOfferData({
        brandId: new Types.ObjectId(),
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/offers')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(offerData)
        .expect(400);

      expect(response.body.message).toBe('Invalid brand');
    });

    it('should return 400 if category id is not valid', async () => {
      const offerData = generateOfferData({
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
      const offerData = generateOfferData({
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
    });

    it('should return 409 when creating an offer with the same name', async () => {
      const offerData = generateOfferData({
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

      expect(response.body.message).toEqual('Offer is already active');
    });

    it('should return 401 when creating offer without auth token', async () => {
      const offerData = generateOfferData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      await request(app.getHttpServer())
        .post('/api/v2/offers')
        .send(offerData)
        .expect(401);
    });

    it('should return 403 when creating offer with user auth token', async () => {
      const offerData = generateOfferData({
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

  // describe.skip('/offers/:id (PUT) - Update Product', () => {
  //   it('should return 400 if offer data is not valid', async () => {
  //     const offerData = generateOfferData({
  //       brandId: brand.id as Types.ObjectId,
  //       categoryId: CATEGORIES.footwear_sneakers.id,
  //     });

  //     const createdOffer = (await app.get(OffersService).create(offerData))
  //       .data;
  //     cleanupArray.push(createdOffer);

  //     const invalidUpdatedProductData = {
  //       ...offerData,
  //       name: undefined,
  //       description: undefined,
  //       gender: 'invalid',
  //       season: 'invalid',
  //       sizes: [],
  //       images: ['invalid'],
  //     };

  //     const response = await request(app.getHttpServer())
  //       .put(`/api/v2/offers/${createdOffer.id}`)
  //       .set('Content-Type', 'application/json')
  //       .set('Authorization', `Bearer ${authTokenAdmin}`)
  //       .send(invalidUpdatedProductData)
  //       .expect(400);

  //     expect(response.body.message).toEqual([
  //       'name should not be empty',
  //       'name must be a string',
  //       'description should not be empty',
  //       'description must be a string',
  //       'gender must be one of the following values: male, female, unisex',
  //       'season must be one of the following values: spring_summer, fall_winter',
  //       'sizes must contain at least 1 elements',
  //       'each value in images must be a URL address',
  //     ]);
  //   });

  //   it('should return 404 if product id is not valid', async () => {
  //     const productData = generateProductData({
  //       brandId: new Types.ObjectId(),
  //       categoryId: CATEGORIES.footwear_sneakers.id,
  //     });

  //     const response = await request(app.getHttpServer())
  //       .put('/api/v2/products/123')
  //       .set('Content-Type', 'application/json')
  //       .set('Authorization', `Bearer ${authTokenAdmin}`)
  //       .send(productData)
  //       .expect(404);

  //     expect(response.body.message).toBe('Product not found');
  //   });

  //   it('should return 200 and update a product', async () => {
  //     const productData = generateProductData({
  //       brandId: brand.id as Types.ObjectId,
  //       categoryId: CATEGORIES.footwear_sneakers.id,
  //     });

  //     const createdProduct = (
  //       await app.get(ProductsService).create(productData)
  //     ).data;
  //     cleanupArray.push(createdProduct);

  //     const updatedProductData = {
  //       ...productData,
  //       name: 'Updated Product',
  //       description: 'Updated Description',
  //       categoryId: CATEGORIES.footwear_boots.id,
  //     };
  //     const response = await request(app.getHttpServer())
  //       .put(`/api/v2/products/${createdProduct.id}`)
  //       .set('Content-Type', 'application/json')
  //       .set('Authorization', `Bearer ${authTokenAdmin}`)
  //       .send(updatedProductData)
  //       .expect(200);

  //     const updatedProduct = response.body.data;

  //     expect(updatedProduct.id).toBeDefined();
  //     expect(updatedProduct.name).toBe(updatedProductData.name);
  //     expect(updatedProduct.description).toBe(updatedProductData.description);
  //     expect(updatedProduct.categoryId).toBe(updatedProductData.categoryId);
  //     expect(updatedProduct.categoryName).toBe(createdProduct.categoryName);
  //     expect(updatedProduct.brandId).toBe(createdProduct.brandId);
  //     expect(updatedProduct.brandName).toBe(createdProduct.brandName);
  //   });

  //   it('should return 401 when updating product without auth token', async () => {
  //     const productData = generateProductData({
  //       brandId: brand.id as Types.ObjectId,
  //       categoryId: CATEGORIES.footwear_sneakers.id,
  //     });

  //     const createdOffer = (await app.get(OffersService).create(offerData))
  //       .data;
  //     cleanupArray.push(createdOffer);

  //     await request(app.getHttpServer())
  //       .put(`/api/v2/products/${createdProduct.id}`)
  //       .send(productData)
  //       .expect(401);
  //   });

  //   it('should return 403 when updating product with user auth token', async () => {
  //     const productData = generateProductData({
  //       brandId: brand.id as Types.ObjectId,
  //       categoryId: CATEGORIES.footwear_sneakers.id,
  //     });

  //     const createdProduct = (
  //       await app.get(ProductsService).create(productData)
  //     ).data;
  //     cleanupArray.push(createdProduct);

  //     const response = await request(app.getHttpServer())
  //       .put(`/api/v2/products/${createdProduct.id}`)
  //       .set('Authorization', `Bearer ${authTokenUser}`)
  //       .send(productData)
  //       .expect(403);

  //     expect(response.body.message).toBe('Forbidden resource');
  //     expect(response.body.error).toBe('Forbidden');
  //   });
  // });

  describe('/offers (GET) - Get Offers', () => {
    it('should return 200 and return all offers without query params (default page & limit)', async () => {
      const offersDataArray = Array.from({ length: 30 }, () =>
        generateOfferData({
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
        generateOfferData({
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
        generateOfferData({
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
      const offerData1 = generateOfferData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateOfferData({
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
      const offerData1 = generateOfferData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateOfferData({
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
      const offerData1 = generateOfferData({
        brandId: brandUsedInSearch.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateOfferData({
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
      const offerData1 = generateOfferData({
        brandId: brandUsedInSearch.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });
      const offerData2 = generateOfferData({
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
      const offerData = generateOfferData({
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

      expect(offer.id).toBeDefined();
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

    it('should return 200 and get offer by id for user role', async () => {
      const offerData = generateOfferData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdOffer = (await app.get(OffersService).create(offerData))
        .data;
      cleanupArray.push(createdOffer);

      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${createdOffer.id}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(200);

      const offer = response.body.data;

      expect(offer.id).toBeDefined();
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

      expect(response.body.message).toBe('Offer not found');
    });

    it('should return 404 when id is not a valid mongo object id for user role', async () => {
      const invalidId = '123';
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);

      expect(response.body.message).toBe('Offer not found');
    });

    it('should return 404 when offer is not found for admin role', async () => {
      const invalidId = new Types.ObjectId();
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(404);

      expect(response.body.message).toBe('Offer not found');
    });

    it('should return 404 when offer is not found for user role', async () => {
      const invalidId = new Types.ObjectId();
      const response = await request(app.getHttpServer())
        .get(`/api/v2/offers/${invalidId}`)
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(404);

      expect(response.body.message).toBe('Offer not found');
    });

    it('should return 401 when getting offer without auth token', async () => {
      const offerData = generateOfferData({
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
});
