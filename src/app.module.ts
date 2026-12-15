
import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { OffersModule } from './offers/offers.module.js';
import { ApplicationsModule } from './applications/applications.module.js';
import { CvModule } from './cv/cv.module.js';
import { HealthController } from './health/health.controller.js';

export const { ObserveModule, ObserveInstrument } =
  createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend_task-d',
    }),

    // Permet à l'application d'utiliser PrismaService.
    PrismaModule,

    AuthModule,

    OffersModule,

    ApplicationsModule,

    CvModule,
  ],
    controllers: [AppController, HealthController],
  providers: [AppService],
})
export class AppModule {}
