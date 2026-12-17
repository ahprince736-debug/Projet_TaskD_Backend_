import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('TECH-04 AppController', () => {
  it('Given the root route, When requesting the greeting, Then it returns Hello World!', () => {
    const controller = new AppController(new AppService());

    const result = controller.getHello();

    expect(result).toBe('Hello World!');
  });
});
