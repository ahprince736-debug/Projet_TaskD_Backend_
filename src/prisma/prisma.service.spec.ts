import { afterEach, vi } from 'vitest';

import { PrismaService } from './prisma.service.js';

describe('TECH-03 PrismaService', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('Given no DATABASE_URL, When creating the service, Then an explicit error is raised', () => {
    vi.stubEnv('DATABASE_URL', '');

    const creation = () => new PrismaService();

    expect(creation).toThrow('DATABASE_URL est absente');
  });

  it('Given a DATABASE_URL, When the module starts, Then the connection is opened', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://user:pass@localhost:5432/db');
    const service = new PrismaService();
    const connect = vi.spyOn(service, '$connect').mockResolvedValue(undefined);

    await service.onModuleInit();

    expect(connect).toHaveBeenCalledOnce();
  });

  it('Given a DATABASE_URL, When the module stops, Then the connection is closed', async () => {
    vi.stubEnv('DATABASE_URL', 'postgresql://user:pass@localhost:5432/db');
    const service = new PrismaService();
    const disconnect = vi
      .spyOn(service, '$disconnect')
      .mockResolvedValue(undefined);

    await service.onModuleDestroy();

    expect(disconnect).toHaveBeenCalledOnce();
  });
});
