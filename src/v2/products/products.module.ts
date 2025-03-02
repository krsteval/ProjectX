import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductController } from './products.controller';
import { Product, ProductSchema } from './product.schema';
import { BrandsV2Module } from '../brands/brands.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
    BrandsV2Module,
  ],
  controllers: [ProductController],
  providers: [ProductsService],
})
export class ProductsV2Module {}
