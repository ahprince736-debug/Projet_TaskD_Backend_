import { Test } from '@nestjs/testing';
import { OffersController } from './offers.controller.js';
import { OffersService } from './offers.service.js';
import { SessionGuard } from '../auth/guards/session/session.guard.js';

describe('US-07 OffersController', () => {
  it('Given the offers module, When the controller is resolved, Then it is defined', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [OffersController],
      providers: [{ provide: OffersService, useValue: {} }],
    })
      .overrideGuard(SessionGuard)
      .useValue({ canActivate: () => true })
      .compile();

    const controller = moduleRef.get(OffersController);

    expect(controller).toBeDefined();
  });
});