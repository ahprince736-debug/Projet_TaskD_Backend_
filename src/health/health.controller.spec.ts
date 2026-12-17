import { HealthController } from './health.controller.js';

describe('TECH-01 HealthController', () => {
  it('Given a running API, When requesting the health status, Then the status is ok', () => {
    const controller = new HealthController();

    const result = controller.check();

    expect(result.status).toBe('ok');
  });
});
