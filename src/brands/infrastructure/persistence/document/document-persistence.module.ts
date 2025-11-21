import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BrandSchema, BrandSchemaClass } from './entities/brand.schema';
import { BrandRepository } from '../brand.repository';
import { BrandDocumentRepository } from './repositories/brand.repository';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BrandSchemaClass.name, schema: BrandSchema },
    ]),
  ],
  providers: [
    {
      provide: BrandRepository,
      useClass: BrandDocumentRepository,
    },
  ],
  exports: [BrandRepository],
})
export class DocumentFilePersistenceModule {}
