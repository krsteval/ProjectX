import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, NotFoundException, VersioningType } from '@nestjs/common';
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
import { create } from 'domain';

describe('ProductControllerV2 (e2e)', () => {
    let app: INestApplication;
    let authTokenAdmin: string;
    let authTokenUser: string;
    let cleanupArray: Product[] = [];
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
        brandUsedInSearch = (await app.get(BrandsService).create({ ...generateBrandData(), name: "Find me" })).data;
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
            if (brandUsedInSearch) {
                await app.get(BrandsService).deleteById(brandUsedInSearch.id as Types.ObjectId);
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

    describe('/products (POST) - Create Product', () => {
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

        it('should return 404 if brand id is not valid', async () => {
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

    describe('/products/:id (PUT) - Update Product', () => {
        it('should return 400 if product data is not valid', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const invalidUpdatedProductData = {
                ...productData,
                name: undefined,
                description: undefined,
                gender: 'invalid',
                season: 'invalid',
                sizes: [],
                images: ['invalid'],
            };

            const response = await request(app.getHttpServer())
                .put(`/api/v2/products/${createdProduct.id}`)
                .set('Content-Type', 'application/json')
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .send(invalidUpdatedProductData)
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

        it('should return 404 if product id is not valid', async () => {
            const productData = generateProductData({
                brandId: new Types.ObjectId(),
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const response = await request(app.getHttpServer())
                .put('/api/v2/products/123')
                .set('Content-Type', 'application/json')
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .send(productData)
                .expect(404);

            expect(response.body.message).toBe('Product not found');
        });

        it('should return 200 and update a product', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const updatedProductData = {...productData, name: "Updated Product", description: "Updated Description", categoryId: CATEGORIES.footwear_boots.id };
            const response = await request(app.getHttpServer())
                .put(`/api/v2/products/${createdProduct.id}`)
                .set('Content-Type', 'application/json')
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .send(updatedProductData)
                .expect(200);

            const updatedProduct = response.body.data;

            expect(updatedProduct.id).toBeDefined();
            expect(updatedProduct.name).toBe(updatedProductData.name);
            expect(updatedProduct.description).toBe(updatedProductData.description);
            expect(updatedProduct.categoryId).toBe(updatedProductData.categoryId);
            expect(updatedProduct.categoryName).toBe(createdProduct.categoryName);
            expect(updatedProduct.brandId).toBe(createdProduct.brandId);
            expect(updatedProduct.brandName).toBe(createdProduct.brandName);
        });


        it('should return 401 when updating product without auth token', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            await request(app.getHttpServer())
                .put(`/api/v2/products/${createdProduct.id}`)
                .send(productData)
                .expect(401);
        });

        it('should return 403 when updating product with user auth token', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .put(`/api/v2/products/${createdProduct.id}`)
                .set('Authorization', `Bearer ${authTokenUser}`)
                .send(productData)
                .expect(403);

            expect(response.body.message).toBe('Forbidden resource');
            expect(response.body.error).toBe('Forbidden');
        });
    });

    describe('/products (GET) - Get Products', () => {
        it('should return 200 and return all products without query params (default page & limit)', async () => {
            const productDataArray = Array.from({ length: 30 }, () =>
                generateProductData({
                    brandId: brand.id as Types.ObjectId,
                    categoryId: CATEGORIES.footwear_sneakers.id,
                }),
            );

            await Promise.all(
                productDataArray.map(async (productData) => {
                    const product = (await app.get(ProductsService).create(productData)).data;

                    // Push the product to the cleanup array
                    cleanupArray.push(product);
                    return product;
                }),
            );

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({})
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            expect(response.body.meta.total).toBe(30);
            expect(response.body.meta.page).toBe(1);
            expect(response.body.meta.limit).toBe(25);
            expect(response.body.data.length).toBe(25);
        });

        it('should return 200 and return all products on page 2 with limit 10', async () => {
            const productDataArray = Array.from({ length: 25 }, () =>
                generateProductData({
                    brandId: brand.id as Types.ObjectId,
                    categoryId: CATEGORIES.footwear_sneakers.id,
                }),
            );

            await Promise.all(
                productDataArray.map(async (productData) => {
                    const product = (await app.get(ProductsService).create(productData)).data;

                    // Push the product to the cleanup array
                    cleanupArray.push(product);
                    return product;
                }),
            );

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ page: 3, limit: 5 })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            console.log(response.body);

            expect(response.body.meta.total).toBe(25);
            expect(response.body.meta.page).toBe(3);
            expect(response.body.meta.limit).toBe(5);
            expect(response.body.data.length).toBe(5);
        });

        it('should return 200 and return empty array if page is out of bounds', async () => {
            const productDataArray = Array.from({ length: 25 }, () =>
                generateProductData({
                    brandId: brand.id as Types.ObjectId,
                    categoryId: CATEGORIES.footwear_sneakers.id,
                }),
            );

            await Promise.all(
                productDataArray.map(async (productData) => {
                    const product = (await app.get(ProductsService).create(productData)).data;

                    // Push the product to the cleanup array
                    cleanupArray.push(product);
                    return product;
                }),
            );

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ page: 100, limit: 10 })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const brands = response.body.data;

            expect(brands.length).toBe(0);
            expect(response.body.meta.total).toBe(25);
            expect(response.body.meta.page).toBe(100);
            expect(response.body.meta.limit).toBe(10);
        });

        it('should return 200 and return all products that partially match the name', async () => {
            const productData1 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productData2 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productName = "Find me";

            const product1 = (await app.get(ProductsService).create({ ...productData1, name: productName })).data;
            const product2 = (await app.get(ProductsService).create(productData2)).data;

            // Push the products to the cleanup array
            cleanupArray.push(product1, product2);

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ search: productName.toLowerCase().slice(0, 3) })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const products = response.body.data;

            expect(response.body.meta.total).toBe(1);
            expect(response.body.meta.page).toBe(1);
            expect(response.body.meta.limit).toBe(25);
            expect(products[0].id).toBe(product1.id);
            expect(products[0].name).toBe(product1.name);
        });

        it('should return 200 and return all products that fully match the name', async () => {
            const productData1 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productData2 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productName = "Find me";

            const product1 = (await app.get(ProductsService).create({ ...productData1, name: productName })).data;
            const product2 = (await app.get(ProductsService).create(productData2)).data;

            // Push the products to the cleanup array
            cleanupArray.push(product1, product2);

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ search: productName })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const products = response.body.data;

            expect(response.body.meta.total).toBe(1);
            expect(response.body.meta.page).toBe(1);
            expect(response.body.meta.limit).toBe(25);
            expect(products[0].id).toBe(product1.id);
            expect(products[0].name).toBe(product1.name);
        });

        it('should return 200 and return all products that partially match the brand name', async () => {
            const productData1 = generateProductData({
                brandId: brandUsedInSearch.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productData2 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const partialSearch = brandUsedInSearch.name.toLowerCase().slice(0, 3);

            const product1 = (await app.get(ProductsService).create(productData1)).data;
            const product2 = (await app.get(ProductsService).create(productData2)).data;

            // Push the products to the cleanup array
            cleanupArray.push(product1, product2);

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ search: partialSearch })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const products = response.body.data;

            expect(response.body.meta.total).toBe(1);
            expect(response.body.meta.page).toBe(1);
            expect(response.body.meta.limit).toBe(25);
            expect(products[0].id).toBe(product1.id);
            expect(products[0].name).toBe(product1.name);
            expect(products[0].brandName).toBe(brandUsedInSearch.name);
        });

        it('should return 200 and return all products that fully match the brand name', async () => {
            const productData1 = generateProductData({
                brandId: brandUsedInSearch.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const productData2 = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });
            const brandName = brandUsedInSearch.name;

            const product1 = (await app.get(ProductsService).create(productData1)).data;
            const product2 = (await app.get(ProductsService).create(productData2)).data;

            // Push the brand and products to the cleanup array
            cleanupArray.push(product1, product2);

            const response = await request(app.getHttpServer())
                .get('/api/v2/products')
                .query({ search: brandName })
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const products = response.body.data;

            expect(response.body.meta.total).toBe(1);
            expect(response.body.meta.page).toBe(1);
            expect(response.body.meta.limit).toBe(25);
            expect(products[0].id).toBe(product1.id);
            expect(products[0].name).toBe(product1.name);
            expect(products[0].brandName).toBe(brandName);
        });
    });

    describe('/products/:id (GET) - Get Product by Id', () => {
        it('should return 200 and get product by id', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .get(`/api/v2/products/${createdProduct.id}`)
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(200);

            const product = response.body.data;

            expect(product.id).toBeDefined();
            expect(product.name).toBe(createdProduct.name);
            expect(product.description).toBe(createdProduct.description);
            expect(product.categoryId).toBe(createdProduct.categoryId);
            expect(product.brandId).toBe(createdProduct.brandId);
            expect(product.brandName).toBe(createdProduct.brandName);
            expect(product.gender).toBe(createdProduct.gender);
            expect(product.season).toBe(createdProduct.season);
            expect(product.baseColor).toBe(createdProduct.baseColor);
            expect(product.sizes).toEqual(createdProduct.sizes);
            expect(product.images).toEqual(createdProduct.images);
            expect(product.retailPrice).toBe(createdProduct.retailPrice);
            expect(product.price).toBe(createdProduct.price);
        });

        it('should return 404 when id is not a valid mongo object id', async () => {
            const invalidId = '123';
            const response = await request(app.getHttpServer())
                .get(`/api/v2/products/${invalidId}`)
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(404);

            expect(response.body.message).toBe('Product not found');
        });

        it('should return 404 when product is not found', async () => {
            const invalidId = new Types.ObjectId();
            const response = await request(app.getHttpServer())
                .get(`/api/v2/products/${invalidId}`)
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(404);

            expect(response.body.message).toBe('Product not found');
        });

        it('should return 401 when getting product without auth token', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .get(`/api/v2/products/${createdProduct.id}`)
                .expect(401);

            expect(response.body.message).toBe('Unauthorized');
        });
    });

    describe('/products/delete/:id (DELETE) - Delete Product', () => {
        it('should return 204 when deleting product', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .delete(`/api/v2/products/${createdProduct.id}`)
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(204);

            expect(response.body.data).toEqual(undefined);

            await expect(app.get(ProductsService).findById(createdProduct.id)).rejects.toThrow(new NotFoundException('Product not found'));
        });

        it('should return 204 when product is not found', async () => {
            const invalidId = new Types.ObjectId();
            const response = await request(app.getHttpServer())
                .delete(`/api/v2/products/${invalidId}`)
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(204);

            expect(response.body.data).toEqual(undefined);
        });

        it('should return 404 when brand is not valid mongo object id', async () => {
            const response = await request(app.getHttpServer())
                .delete('/api/v2/products/123')
                .set('Authorization', `Bearer ${authTokenAdmin}`)
                .expect(404);

            expect(response.body.message).toEqual('Product not found');
        });

        it('should return 401 when deleting product without auth token', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .delete(`/api/v2/products/${createdProduct.id}`)
                .expect(401);

            expect(response.body.message).toBe('Unauthorized');
        });

        it('should return 403 when deleting product with user auth token', async () => {
            const productData = generateProductData({
                brandId: brand.id as Types.ObjectId,
                categoryId: CATEGORIES.footwear_sneakers.id,
            });

            const createdProduct = (await app.get(ProductsService).create(productData)).data;
            cleanupArray.push(createdProduct);

            const response = await request(app.getHttpServer())
                .delete(`/api/v2/products/${createdProduct.id}`)
                .set('Authorization', `Bearer ${authTokenUser}`)
                .expect(403);

            expect(response.body.message).toBe('Forbidden resource');
        });
    });
});
