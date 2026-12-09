
import { Module } from '@nestjs/common';

import { OffersController } from './offers.controller.js';
import { OffersService } from './offers.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [OffersController],
  providers: [OffersService],
})
export class OffersModule {}
