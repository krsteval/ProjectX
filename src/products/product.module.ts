import { Module } from '@nestjs/common';

import { DocumentUserPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { FilesModule } from '../files/files.module';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  imports: [DocumentUserPersistenceModule, FilesModule],
  controllers: [ProductController],
  providers: [ProductService],
  exports: [ProductService, DocumentUserPersistenceModule],
})
export class ProductModule {}
