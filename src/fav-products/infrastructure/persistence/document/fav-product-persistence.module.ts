import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  FavProductSchema,
  FavProductSchemaClass,
} from './entities/fav-product.schema';
import { FavProductRepository } from '../fav-product.repository';
import { FavProductsDocumentRepository } from './repositories/fav-products.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: FavProductSchemaClass.name, schema: FavProductSchema },
    ]),
  ],
  providers: [
    {
      provide: FavProductRepository,
      useClass: FavProductsDocumentRepository,
    },
  ],
  exports: [FavProductRepository],
})
export class FavProductPersistenceModule {}
