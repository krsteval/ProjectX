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
import { ProductsService } from '../src/v2/products/products.service';
import { Product } from '../src/v2/products/product.schema';
import {
  generateBrandData,
  generateProductData,
} from './utils/generateTestingData';
import { CATEGORIES } from '../src/v2/categories/consts';

describe('ProductControllerV2 (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUser: string;
  let cleanupArray: (Product | Brand)[] = [];
  let mongoConnection: Connection;
  let brand: Brand;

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
  });

  afterEach(async () => {
    if (cleanupArray && cleanupArray.length > 0) {
      try {
        const promises = cleanupArray.map((product) =>
          app.get(ProductsService).deleteById(product.id as Types.ObjectId),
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
        const promises = cleanupArray.map((product) =>
          app.get(ProductsService).deleteById(product.id as Types.ObjectId),
        );
        await Promise.all(promises);
      }

      // Delete the brand
      if (brand) {
        await app.get(BrandsService).deleteById(brand.id as Types.ObjectId);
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

  describe.only('/products (POST) - Create Product', () => {
    it('should return 400 if product data is not valid', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const invalidProductData = {
        ...productData,
        name: undefined,
        description: undefined,
        gender: 'invalid',
        season: 'invalid',
        sizes: [],
        images: ['invalid'],
      };

      const response = await request(app.getHttpServer())
        .post('/api/v2/products')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(invalidProductData)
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

    it('should return 400 if brand id is not valid', async () => {
      const productData = generateProductData({
        brandId: new Types.ObjectId(),
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/products')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(productData)
        .expect(400);

      expect(response.body.message).toBe('Invalid brand');
    });

    it('should return 400 if category id is not valid', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: 'invalid',
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/products')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(productData)
        .expect(400);

      expect(response.body.message).toEqual(['invalid category']);
    });

    it('should return 201 and create a new product', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/products')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(productData)
        .expect(201);

      const createdProduct = response.body.data;
      cleanupArray.push(createdProduct);

      expect(createdProduct.id).toBeDefined();
      expect(createdProduct.name).toBe(productData.name);
      expect(createdProduct.description).toBe(productData.description);
      expect(createdProduct.categoryId).toBe(productData.categoryId);
      expect(createdProduct.categoryName).toBeDefined();
      expect(createdProduct.brandId).toBe(productData.brandId);
      expect(createdProduct.brandName).toBeDefined();
      expect(createdProduct.gender).toBe(productData.gender);
      expect(createdProduct.season).toBe(productData.season);
      expect(createdProduct.baseColor).toBe(productData.baseColor);
      expect(createdProduct.sizes).toEqual(productData.sizes);
      expect(createdProduct.images).toEqual(productData.images);
      expect(createdProduct.retailPrice).toBe(productData.retailPrice);
      expect(createdProduct.price).toBe(productData.price);
    });

    it('should return 409 when creating a product with the same name', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const createdProduct = (
        await app.get(ProductsService).create(productData)
      ).data;
      cleanupArray.push(createdProduct);

      const response = await request(app.getHttpServer())
        .post('/api/v2/products')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .send(productData)
        .expect(409);

      expect(response.body.message).toEqual('Product already exists');
    });

    it('should return 401 when creating product without auth token', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      await request(app.getHttpServer())
        .post('/api/v2/products')
        .send(productData)
        .expect(401);
    });

    it('should return 403 when creating product with user auth token', async () => {
      const productData = generateProductData({
        brandId: brand.id as Types.ObjectId,
        categoryId: CATEGORIES.footwear_sneakers.id,
      });

      const response = await request(app.getHttpServer())
        .post('/api/v2/brands')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .send(productData)
        .expect(403);

      expect(response.body.message).toBe('Forbidden resource');
      expect(response.body.error).toBe('Forbidden');
    });
  });

  //   describe('/brands (GET) - Get Brands', () => {
  //     it('should return 200 and get all brands with pagination', async () => {
  //       const brandData = generateBrandData();

  //       const brand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(brand);

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brands = response.body.data;

  //       expect(response.body.meta.total).toBe(1);
  //       expect(response.body.meta.page).toBe(1);
  //       expect(response.body.meta.limit).toBe(25);
  //       expect(brands[0].id).toBe(brand.id);
  //       expect(brands[0].name).toBe(brand.name);
  //       expect(brands[0].description).toBe(brand.description);
  //       expect(brands[0].logoUrl).toBe(brand.logoUrl);
  //     });

  //     it('should return 200 and get all brands on page 2 and limit 10', async () => {
  //       const brandDataArray = Array.from({ length: 25 }, () =>
  //         generateBrandData(),
  //       );

  //       await Promise.all(
  //         brandDataArray.map(async (brandData) => {
  //           const brand = (await app.get(BrandService).create(brandData)).data;
  //           cleanupArray.push(brand);
  //         }),
  //       );

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .query({ page: 2, limit: 10 })
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       expect(response.body.meta.total).toBe(25);
  //       expect(response.body.meta.page).toBe(2);
  //       expect(response.body.meta.limit).toBe(10);
  //     });

  //     it('should return 200 and get all brands on page 3 and limit 10', async () => {
  //       const brandDataArray = Array.from({ length: 25 }, () =>
  //         generateBrandData(),
  //       );

  //       await Promise.all(
  //         brandDataArray.map(async (brandData) => {
  //           const brand = (await app.get(BrandService).create(brandData)).data;
  //           cleanupArray.push(brand);
  //         }),
  //       );

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .query({ page: 3, limit: 10 })
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brands = response.body.data;

  //       expect(brands.length).toBe(5); // 25 brands, 10 per page, 2 pages, 5 brands on page 3
  //       expect(response.body.meta.total).toBe(25);
  //       expect(response.body.meta.page).toBe(3);
  //       expect(response.body.meta.limit).toBe(10);
  //     });

  //     it('should return 200 and get empty array if page is out of bounds', async () => {
  //       const brandDataArray = Array.from({ length: 25 }, () =>
  //         generateBrandData(),
  //       );
  //       const OUT_OF_BOUNDS_PAGE = 100;

  //       await Promise.all(
  //         brandDataArray.map(async (brandData) => {
  //           const brand = (await app.get(BrandService).create(brandData)).data;
  //           cleanupArray.push(brand);
  //         }),
  //       );

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .query({ page: OUT_OF_BOUNDS_PAGE, limit: 10 })
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brands = response.body.data;

  //       expect(brands.length).toBe(0); // 25 brands, 10 per page, 2 pages, 5 brands on page 3
  //       expect(response.body.meta.total).toBe(25);
  //       expect(response.body.meta.page).toBe(OUT_OF_BOUNDS_PAGE);
  //       expect(response.body.meta.limit).toBe(10);
  //     });

  //     it('should return 200 and get all brands that match the name', async () => {
  //       const brandData1 = generateBrandData();
  //       const brandData2 = generateBrandData();

  //       const brand1 = (await app.get(BrandService).create(brandData1)).data;
  //       const brand2 = (await app.get(BrandService).create(brandData2)).data;

  //       cleanupArray.push(brand1, brand2);

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .query({ name: brandData2.name.toLowerCase().trim() })
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brands = response.body.data;

  //       expect(response.body.meta.total).toBe(1);
  //       expect(response.body.meta.page).toBe(1);
  //       expect(response.body.meta.limit).toBe(25);
  //       expect(brands[0].id).toBe(brand2.id);
  //       expect(brands[0].name).toBe(brand2.name);
  //       expect(brands[0].description).toBe(brand2.description);
  //       expect(brands[0].logoUrl).toBe(brand2.logoUrl);
  //     });

  //     it('should return 200 and return only brands that match the partial name', async () => {
  //       const brandData1 = generateBrandData();
  //       const brandData2 = generateBrandData();
  //       const dontMatchBrandData = {
  //         ...generateBrandData(),
  //         name: 'Dont Match',
  //       };

  //       const brand1 = (await app.get(BrandService).create(brandData1)).data;
  //       const brand2 = (await app.get(BrandService).create(brandData2)).data;
  //       const dontMatchBrand = (
  //         await app.get(BrandService).create(dontMatchBrandData)
  //       ).data;

  //       cleanupArray.push(brand1, brand2, dontMatchBrand);

  //       const response = await request(app.getHttpServer())
  //         .get('/api/v2/brands')
  //         .query({ name: 'E2E:Brand'.toLowerCase() })
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brands = response.body.data;

  //       expect(response.body.meta.total).toBe(2);
  //       expect(response.body.meta.page).toBe(1);
  //       expect(response.body.meta.limit).toBe(25);
  //       expect(brands.length).toBe(2);
  //       expect(brands).toEqual(
  //         expect.arrayContaining([
  //           expect.objectContaining({ id: brand1.id, name: brand1.name }),
  //           expect.objectContaining({ id: brand2.id, name: brand2.name }),
  //         ]),
  //       );
  //     });
  //   });

  //   describe('/brands/:id (GET) - Get Brand by Id', () => {
  //     it('should return 200 and get brand by id', async () => {
  //       const brandData = generateBrandData();

  //       const createdBrand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(createdBrand);

  //       const response = await request(app.getHttpServer())
  //         .get(`/api/v2/brands/${createdBrand.id}`)
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(200);

  //       const brand = response.body.data;

  //       expect(brand.id).toBe(createdBrand.id);
  //       expect(brand.name).toBe(createdBrand.name);
  //       expect(brand.description).toBe(createdBrand.description);
  //       expect(brand.logoUrl).toBe(createdBrand.logoUrl);
  //     });

  //     it('should return 404 when id is not a valid mongo object id', async () => {
  //       const invalidId = '123';
  //       const response = await request(app.getHttpServer())
  //         .get(`/api/v2/brands/${invalidId}`)
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(404);

  //       expect(response.body.message).toBe('Brand not found');
  //     });

  //     it('should return 404 when brand is not found', async () => {
  //       const invalidId = new Types.ObjectId();
  //       const response = await request(app.getHttpServer())
  //         .get(`/api/v2/brands/${invalidId}`)
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(404);

  //       expect(response.body.message).toBe('Brand not found');
  //     });

  //     it('should return 401 when getting brand without auth token', async () => {
  //       const brandData = generateBrandData();

  //       const createdBrand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(createdBrand);

  //       const response = await request(app.getHttpServer())
  //         .get(`/api/v2/brands/${createdBrand.id}`)
  //         .expect(401);

  //       expect(response.body.message).toBe('Unauthorized');
  //     });
  //   });

  //   describe('/brands/delete/:id (DELETE) - Delete Brand', () => {
  //     it('should return 204 when deleting brand', async () => {
  //       const brandData = generateBrandData();

  //       const createdBrand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(createdBrand);

  //       const response = await request(app.getHttpServer())
  //         .delete(`/api/v2/brands/${createdBrand.id}`)
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(204);

  //       expect(response.body.data).toEqual(undefined);
  //     });

  //     it('should return 204 when brand is not found', async () => {
  //       const invalidId = new Types.ObjectId();
  //       const response = await request(app.getHttpServer())
  //         .delete(`/api/v2/brands/${invalidId}`)
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(204);

  //       expect(response.body.data).toEqual(undefined);
  //     });

  //     it('should return 404 when brand is not valid mongo object id', async () => {
  //       const response = await request(app.getHttpServer())
  //         .delete('/api/v2/brands/123')
  //         .set('Authorization', `Bearer ${authTokenAdmin}`)
  //         .expect(404);

  //       expect(response.body.message).toEqual('Brand not found');
  //     });

  //     it('should return 401 when deleting brand without auth token', async () => {
  //       const brandData = generateBrandData();

  //       const createdBrand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(createdBrand);

  //       const response = await request(app.getHttpServer())
  //         .delete(`/api/v2/brands/${createdBrand.id}`)
  //         .expect(401);

  //       expect(response.body.message).toBe('Unauthorized');
  //     });

  //     it('should return 403 when deleting brand with user auth token', async () => {
  //       const brandData = generateBrandData();

  //       const createdBrand = (await app.get(BrandService).create(brandData)).data;
  //       cleanupArray.push(createdBrand);

  //       const response = await request(app.getHttpServer())
  //         .delete(`/api/v2/brands/${createdBrand.id}`)
  //         .set('Authorization', `Bearer ${authTokenUser}`)
  //         .expect(403);

  //       expect(response.body.message).toBe('Forbidden resource');
  //     });
  //   });
});
