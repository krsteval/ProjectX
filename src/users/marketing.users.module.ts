import { Module } from '@nestjs/common';

import { UsersService } from './users.service';
import { DocumentUserPersistenceModule } from './infrastructure/persistence/document/document-persistence.module';
import { FilesModule } from '../files/files.module';
import { MarketingUsersController } from './marketing.users.controller';

@Module({
  imports: [DocumentUserPersistenceModule, FilesModule],
  controllers: [MarketingUsersController],
  providers: [UsersService],
  exports: [UsersService, DocumentUserPersistenceModule],
})
export class MarketingUsersModule {}
