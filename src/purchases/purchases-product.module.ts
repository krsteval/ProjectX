import { Module } from '@nestjs/common';

import { PurchasesProductPersistenceModule } from './infrastructure/persistence/document/purchases-product-persistence.module';
import { PurchasesProductController } from './purchases-product.controller';
import { PurchasesProductService } from './purchases-product.service';

@Module({
  imports: [PurchasesProductPersistenceModule],
  controllers: [PurchasesProductController],
  providers: [PurchasesProductService],
  exports: [PurchasesProductService, PurchasesProductPersistenceModule],
})
export class PurchasesProductModule {}
