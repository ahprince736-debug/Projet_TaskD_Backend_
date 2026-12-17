import 'reflect-metadata';

import { AppController } from './app.controller.js';
import { AppModule } from './app.module.js';
import { ApplicationsController } from './applications/applications.controller.js';
import { ApplicationsModule } from './applications/applications.module.js';
import { ApplicationsService } from './applications/applications.service.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { SessionGuard } from './auth/guards/session/session.guard.js';
import { CvController } from './cv/cv.controller.js';
import { CvModule } from './cv/cv.module.js';
import { CvService } from './cv/cv.service.js';
import { HealthController } from './health/health.controller.js';
import { OffersController } from './offers/offers.controller.js';
import { OffersModule } from './offers/offers.module.js';
import { OffersService } from './offers/offers.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';

// Lit les métadonnées déclarées par @Module() : controllers, providers, exports, imports.
function declared(key: string, moduleClass: object): unknown[] {
  return Reflect.getMetadata(key, moduleClass) ?? [];
}

describe('TECH-01 AppModule registration', () => {
  it('Given the application module, When reading its controllers, Then the health route is registered', () => {
    const module = AppModule;

    const controllers = declared('controllers', module);

    expect(controllers).toContain(HealthController);
  });

  it('Given the application module, When reading its controllers, Then the root route is registered', () => {
    const module = AppModule;

    const controllers = declared('controllers', module);

    expect(controllers).toContain(AppController);
  });

  it('Given the application module, When reading its imports, Then every feature module is included', () => {
    const module = AppModule;

    const imports = declared('imports', module);

    expect(imports).toEqual(
      expect.arrayContaining([PrismaModule, AuthModule, OffersModule, ApplicationsModule, CvModule]),
    );
  });
});

describe('TECH-02 AuthModule registration', () => {
  it('Given the auth module, When reading its controllers, Then the auth routes are registered', () => {
    const module = AuthModule;

    const controllers = declared('controllers', module);

    expect(controllers).toEqual([AuthController]);
  });

  it('Given the auth module, When reading its exports, Then the session guard is shared with other modules', () => {
    const module = AuthModule;

    const exported = declared('exports', module);

    expect(exported).toContain(SessionGuard);
  });
});

describe('TECH-03 PrismaModule registration', () => {
  it('Given the prisma module, When reading its exports, Then the database service is shared', () => {
    const module = PrismaModule;

    const exported = declared('exports', module);

    expect(exported).toContain(PrismaService);
  });
});

describe('US-06 OffersModule registration', () => {
  it('Given the offers module, When reading its controllers, Then the offers routes are registered', () => {
    const module = OffersModule;

    const controllers = declared('controllers', module);

    expect(controllers).toEqual([OffersController]);
  });

  it('Given the offers module, When reading its providers, Then the offers service is provided', () => {
    const module = OffersModule;

    const providers = declared('providers', module);

    expect(providers).toEqual([OffersService]);
  });
});

describe('US-08 CvModule registration', () => {
  it('Given the cv module, When reading its controllers, Then the cv routes are registered', () => {
    const module = CvModule;

    const controllers = declared('controllers', module);

    expect(controllers).toEqual([CvController]);
  });

  it('Given the cv module, When reading its providers, Then the cv service is provided', () => {
    const module = CvModule;

    const providers = declared('providers', module);

    expect(providers).toEqual([CvService]);
  });
});

describe('US-09 ApplicationsModule registration', () => {
  it('Given the applications module, When reading its controllers, Then the applications routes are registered', () => {
    const module = ApplicationsModule;

    const controllers = declared('controllers', module);

    expect(controllers).toEqual([ApplicationsController]);
  });

  it('Given the applications module, When reading its providers, Then the applications service is provided', () => {
    const module = ApplicationsModule;

    const providers = declared('providers', module);

    expect(providers).toEqual([ApplicationsService]);
  });
});
