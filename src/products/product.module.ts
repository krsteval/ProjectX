import { Module } from '@nestjs/common';

import { DocumentUserPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { FilesModule } from '../files/files.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { BrandModule } from '../brands/brand.module';
import { UsersModule } from '../users/users.module';
import { PurchasesProductModule } from '../purchases/purchases-product.module';

@Module({
  imports: [
    DocumentUserPersistenceModule,
    FilesModule,
    BrandModule,
    UsersModule,
    PurchasesProductModule,
  ],
  controllers: [ProductController],
  providers: [ProductService],
  exports: [ProductService, DocumentUserPersistenceModule],
})
export class ProductModule {}
