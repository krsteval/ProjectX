import { Module } from '@nestjs/common';
import { UsersModule } from './users/users.module';
import { FilesModule } from './files/files.module';
import { AuthModule } from './auth/auth.module';
import databaseConfig from './database/config/database.config';
import authConfig from './auth/config/auth.config';
import appConfig from './config/app.config';
import mailConfig from './mail/config/mail.config';
import fileConfig from './files/config/file.config';
import path from 'path';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { I18nModule } from 'nestjs-i18n/dist/i18n.module';
import { HeaderResolver } from 'nestjs-i18n';
import { MailModule } from './mail/mail.module';
import { HomeModule } from './home/home.module';
import { AllConfigType } from './config/config.type';
import { SessionModule } from './session/session.module';
import { MailerModule } from './mailer/mailer.module';
import { MongooseModule } from '@nestjs/mongoose';
import { MongooseConfigService } from './database/mongoose-config.service';
import { ProductModule } from './products/product.module';
import { BrandModule } from './brands/brand.module';
import { FavProductModule } from './fav-products/fav-product.module';
import { PurchasesProductModule } from './purchases/purchases-product.module';
import { MarketingUsersModule } from './users/marketing.users.module';
import { BrandsV2Module } from './v2/brands/brands.module';
import { CategoriesV2Module } from './v2/categories/categories.module';
import { ProductsV2Module } from './v2/products/products.module';
import { OffersV2Module } from './v2/offers/offers.module';
import { ScheduleModule } from '@nestjs/schedule';
import { GroupPurchasesModuleV2 } from './v2/group-purchases/group-purchases.module';
import { WishlistV2Module } from './v2/whishlist/wishlist.module';
import { ChannelsModule } from './v2/channels/channels.module';
import { UserBagModule } from './v2/user-bag/user-bag.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, authConfig, appConfig, mailConfig, fileConfig],
      envFilePath: ['.env'],
    }),
    MongooseModule.forRootAsync({
      useClass: MongooseConfigService,
    }),
    I18nModule.forRootAsync({
      useFactory: (configService: ConfigService<AllConfigType>) => ({
        fallbackLanguage: configService.getOrThrow('app.fallbackLanguage', {
          infer: true,
        }),
        loaderOptions: { path: path.join(__dirname, '/i18n/'), watch: true },
      }),
      resolvers: [
        {
          use: HeaderResolver,
          useFactory: (configService: ConfigService<AllConfigType>) => {
            return [
              configService.get('app.headerLanguage', {
                infer: true,
              }),
            ];
          },
          inject: [ConfigService],
        },
      ],
      imports: [ConfigModule],
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    UsersModule,
    FilesModule,
    AuthModule,
    SessionModule,
    MailModule,
    MailerModule,
    HomeModule,
    ProductModule,
    BrandModule,
    FavProductModule,
    PurchasesProductModule,
    MarketingUsersModule,
    BrandsV2Module,
    CategoriesV2Module,
    ProductsV2Module,
    OffersV2Module,
    GroupPurchasesModuleV2,
    WishlistV2Module,
    ChannelsModule,
    UserBagModule,
  ],
})
export class AppModule {}
