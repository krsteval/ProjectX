import { Injectable, OnModuleInit } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { OffersService } from './offers.service';

@Injectable()
export class OffersCronService implements OnModuleInit {
  private running = false;

  constructor(private readonly offersService: OffersService) {}

  onModuleInit() {
    console.log('OffersCronService initialized');
  }

  // // Every 45 seconds
  // @Interval(45_000)
  // async tick() {
  //   // console.log(`Tick at ${new Date().toISOString()}`);
  //   if (this.running) {
  //     console.log('Previous tick still running, skipping.');
  //     return;
  //   }
  //   this.running = true;
  //   try {
  //     await this.offersService.handleOfferStatusCron();
  //   } catch (e) {
  //     console.log('Tick error', e as any);
  //   } finally {
  //     this.running = false;
  //   }
  // }
}
