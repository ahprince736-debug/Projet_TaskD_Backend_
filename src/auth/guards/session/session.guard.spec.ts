import { SessionGuard } from './session.guard.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';

describe('SessionGuard', () => {
  it('should be defined', () => {
    const prismaMock = {} as unknown as PrismaService;
    expect(new SessionGuard(prismaMock)).toBeDefined();
  });
});
