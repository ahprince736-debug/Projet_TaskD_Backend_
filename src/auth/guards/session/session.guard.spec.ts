import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { vi } from 'vitest';

import type { PrismaService } from '../../../prisma/prisma.service.js';
import { SessionGuard } from './session.guard.js';

type FakeRequest = {
  headers: { authorization?: string };
  user?: { id: string; accountType: string };
};

function contextFor(request: FakeRequest): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function sessionFor(user: Record<string, unknown>) {
  return { id: 'session-1', login_attempts: { users: user } };
}

// Fausse base de données : la session trouvée est celle qu'on lui donne.
function setup(session: unknown = null) {
  const prisma = {
    sessions: {
      findFirst: vi.fn().mockResolvedValue(session),
      update: vi.fn().mockResolvedValue({}),
    },
  };
  const guard = new SessionGuard(prisma as unknown as PrismaService);
  return { prisma, guard };
}

describe('TECH-02 SessionGuard', () => {
  it('Given no Authorization header, When checking access, Then the request is refused', async () => {
    const { guard } = setup();
    const context = contextFor({ headers: {} });

    const attempt = guard.canActivate(context);

    await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a header that is not a Bearer token, When checking access, Then the request is refused', async () => {
    const { guard } = setup();
    const context = contextFor({ headers: { authorization: 'Basic abc' } });

    const attempt = guard.canActivate(context);

    await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given an empty Bearer token, When checking access, Then the request is refused', async () => {
    const { guard } = setup();
    const context = contextFor({ headers: { authorization: 'Bearer    ' } });

    const attempt = guard.canActivate(context);

    await expect(attempt).rejects.toThrow('Jeton de session manquant.');
  });

  it('Given an unknown or expired session, When checking access, Then the request is refused', async () => {
    const { guard } = setup(null);
    const context = contextFor({ headers: { authorization: 'Bearer token-1' } });

    const attempt = guard.canActivate(context);

    await expect(attempt).rejects.toThrow('Session invalide ou expirée.');
  });

  it('Given a suspended user, When checking access, Then the request is refused', async () => {
    const { guard } = setup(sessionFor({ id: 'user-1', is_suspended: true }));
    const context = contextFor({ headers: { authorization: 'Bearer token-1' } });

    const attempt = guard.canActivate(context);

    await expect(attempt).rejects.toThrow('Ce compte est suspendu.');
  });

  it('Given a valid session, When checking access, Then the request is allowed', async () => {
    const { guard } = setup(sessionFor({ id: 'user-1', is_suspended: false }));
    const context = contextFor({ headers: { authorization: 'Bearer token-1' } });

    const allowed = await guard.canActivate(context);

    expect(allowed).toBe(true);
  });

  it('Given a token, When looking up the session, Then only its SHA-256 hash is used', async () => {
    const { prisma, guard } = setup(
      sessionFor({ id: 'user-1', is_suspended: false }),
    );
    const context = contextFor({ headers: { authorization: 'Bearer token-1' } });

    await guard.canActivate(context);
    const expectedHash = createHash('sha256').update('token-1').digest('hex');

    expect(prisma.sessions.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ token_hash: expectedHash }),
      }),
    );
  });

  it('Given a valid session, When checking access, Then the last activity is refreshed', async () => {
    const { prisma, guard } = setup(
      sessionFor({ id: 'user-1', is_suspended: false }),
    );
    const context = contextFor({ headers: { authorization: 'Bearer token-1' } });

    await guard.canActivate(context);

    expect(prisma.sessions.update).toHaveBeenCalledWith({
      where: { id: 'session-1' },
      data: { last_activity_at: expect.any(Date) },
    });
  });

  it('Given a user with a collaborator profile, When checking access, Then the request carries a collaborator identity', async () => {
    const { guard } = setup(
      sessionFor({ id: 'user-1', is_suspended: false, collaborators: {} }),
    );
    const request: FakeRequest = {
      headers: { authorization: 'Bearer token-1' },
    };

    await guard.canActivate(contextFor(request));

    expect(request.user).toEqual({ id: 'user-1', accountType: 'collaborator' });
  });

  it('Given a user without collaborator profile, When checking access, Then the request carries a delegator identity', async () => {
    const { guard } = setup(
      sessionFor({ id: 'user-2', is_suspended: false, collaborators: null }),
    );
    const request: FakeRequest = {
      headers: { authorization: 'Bearer token-1' },
    };

    await guard.canActivate(contextFor(request));

    expect(request.user).toEqual({ id: 'user-2', accountType: 'delegator' });
  });
});
