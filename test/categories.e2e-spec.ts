import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, VersioningType } from '@nestjs/common';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  TESTER_EMAIL,
  TESTER_PASSWORD,
} from './utils/constants';

describe('CategoriesControllerV2 (e2e)', () => {
  let app: INestApplication;
  let authTokenAdmin: string;
  let authTokenUser: string;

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
  });

  afterAll(async () => {
    try {
      // Close the application
      await app.close();

      // Add a small delay to ensure all connections are closed
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error('AfterAll cleanup failed:', error);
    }
  });

  describe('/categories (GET) - Get Categories', () => {
    it('should return 401 when user is not authenticated', async () => {
      await request(app.getHttpServer()).get('/api/v2/categories').expect(401);
    });

    it('should return 403 when user is not admin', async () => {
      await request(app.getHttpServer())
        .get('/api/v2/categories')
        .set('Authorization', `Bearer ${authTokenUser}`)
        .expect(403);
    });

    it('should return 200 and get the first page of all categories with limit 2', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 2, type: 'category' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(3);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(2);

      const categories = response.body.data;
      expect(categories.length).toBe(2);
      expect(categories[0].id).toBe('accessories');
      expect(categories[0].name).toBe('Accessories');
      expect(categories[1].id).toBe('clothing');
      expect(categories[1].name).toBe('Clothing');
    });

    it('should return 200 and get the second page of all categories with limit 2', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 2, limit: 2, type: 'category' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(3);
      expect(response.body.meta.page).toBe(2);
      expect(response.body.meta.limit).toBe(2);

      const categories = response.body.data;
      expect(categories.length).toBe(1);
      expect(categories[0].id).toBe('footwear');
      expect(categories[0].name).toBe('Footwear');
    });

    it('should return 200 and get all subcategories with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 15, type: 'subcategory' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(25);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(15);
    });

    it('should return 200 and get only footwear category with partial search', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 25, search: 'foot', type: 'category' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);

      const categories = response.body.data;
      expect(categories[0].id).toBe('footwear');
      expect(categories[0].name).toBe('Footwear');
    });

    it('should return 200 and get only footwear subcategory with partial search', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 25, search: 'foot', type: 'subcategory' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(7);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);

      const categories = response.body.data;
      expect(categories[0].id).toBe('footwear_boots');
      expect(categories[0].name).toBe('Boots');
    });

    it('should return 200 and get only subcategories of accessories category with partial search', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 25, search: 'acces', type: 'subcategory' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(7);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);

      const categories = response.body.data;
      expect(categories[0].id).toBe('accessories_bags');
      expect(categories[0].name).toBe('Bags');
    });

    it('should return 200 and get only bags subcategory with partial search', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v2/categories')
        .query({ page: 1, limit: 25, search: 'ba', type: 'subcategory' })
        .set('Authorization', `Bearer ${authTokenAdmin}`)
        .expect(200);

      expect(response.body.meta.total).toBe(1);
      expect(response.body.meta.page).toBe(1);
      expect(response.body.meta.limit).toBe(25);

      const categories = response.body.data;
      expect(categories[0].id).toBe('accessories_bags');
      expect(categories[0].name).toBe('Bags');
    });
  });
});
