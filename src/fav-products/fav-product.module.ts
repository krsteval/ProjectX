import { Module } from '@nestjs/common';

import { FavProductPersistenceModule } from './infrastructure/persistence/document/fav-product-persistence.module';
import { FavProductController } from './fav-product.controller';
import { FavProductService } from './fav-product.service';

@Module({
  imports: [FavProductPersistenceModule],
  controllers: [FavProductController],
  providers: [FavProductService],
  exports: [FavProductService, FavProductPersistenceModule],
})
export class FavProductModule {}
