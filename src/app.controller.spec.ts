import { Test } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('TECH-02 AppController', () => {
  it('Given the root route, When requesting the greeting, Then it returns Hello World!', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    const result = moduleRef.get(AppController).getHello();

    expect(result).toBe('Hello World!');
  });
});