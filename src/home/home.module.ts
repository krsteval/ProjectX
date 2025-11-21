import { Module } from '@nestjs/common';
import { HomeService } from './home.service';
import { HomeController } from './home.controller';
import { ConfigModule } from '@nestjs/config';
import { ProductModule } from '../products/product.module';
import { BrandModule } from '../brands/brand.module';

@Module({
  imports: [ConfigModule, ProductModule, BrandModule],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
