import { Module } from '@nestjs/common';
import { BrandService } from './brand.service';
import { DocumentFilePersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { BrandController } from './brand.controller';

@Module({
  imports: [DocumentFilePersistenceModule],
  providers: [BrandService],
  controllers: [BrandController],
  exports: [BrandService, DocumentFilePersistenceModule],
})
export class BrandModule {}
