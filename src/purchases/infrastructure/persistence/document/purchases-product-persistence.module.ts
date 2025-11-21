import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PurchasesProductSchema,
  PurchasesProductSchemaClass,
} from './entities/purchases-product.schema';
import { PurchasesProductRepository } from '../purchases-product.repository';
import { PurchasesProductsDocumentRepository } from './repositories/purchases-products.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: PurchasesProductSchemaClass.name,
        schema: PurchasesProductSchema,
      },
    ]),
  ],
  providers: [
    {
      provide: PurchasesProductRepository,
      useClass: PurchasesProductsDocumentRepository,
    },
  ],
  exports: [PurchasesProductRepository],
})
export class PurchasesProductPersistenceModule {}
