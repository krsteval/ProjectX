import { Module } from '@nestjs/common';

import { PurchasesProductPersistenceModule } from './infrastructure/persistence/document/purchases-product-persistence.module';
import { PurchasesProductController } from './purchases-product.controller';
import { PurchasesProductService } from './purchases-product.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [PurchasesProductPersistenceModule, UsersModule],
  controllers: [PurchasesProductController],
  providers: [PurchasesProductService],
  exports: [PurchasesProductService, PurchasesProductPersistenceModule],
})
export class PurchasesProductModule {}
