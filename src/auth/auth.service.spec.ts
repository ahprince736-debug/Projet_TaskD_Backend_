import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { hashSync } from 'bcryptjs';
import { createHash } from 'node:crypto';
import { vi } from 'vitest';

import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

// Hash rapide (coût 4) du mot de passe de test : compare() accepte tous les coûts.
const PASSWORD_HASH = hashSync('Password1', 4);

function createPrismaMock() {
  const prisma = {
    users: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
    collaborators: { create: vi.fn() },
    delegators: { create: vi.fn() },
    login_attempts: { findMany: vi.fn(), create: vi.fn() },
    sessions: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(
    async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma),
  );
  return prisma;
}

// Fausse base de données : aucune connexion réelle, seulement des réponses connues.
function setup() {
  const prisma = createPrismaMock();
  prisma.users.findUnique.mockResolvedValue(null);
  prisma.users.create.mockResolvedValue({
    id: 'user-1',
    email: 'ada@example.com',
    password_hash: 'stored-hash',
  });
  prisma.users.findFirst.mockResolvedValue({
    id: 'user-1',
    email: 'ada@example.com',
    password_hash: PASSWORD_HASH,
    is_suspended: false,
  });
  prisma.login_attempts.findMany.mockResolvedValue([]);
  prisma.login_attempts.create.mockResolvedValue({ id: 'attempt-1' });
  const service = new AuthService(prisma as unknown as PrismaService);
  return { prisma, service };
}

function registerDto(overrides: Partial<RegisterDto> = {}): RegisterDto {
  return {
    last_name: 'Lovelace',
    first_name: 'Ada',
    username: 'ada',
    profession: 'Engineer',
    phone_number: '+22912345678',
    email: 'ada@example.com',
    password: 'Password1',
    accept_cgu: true,
    account_type: 'collaborator',
    ...overrides,
  };
}

function loginDto(overrides: Partial<LoginDto> = {}): LoginDto {
  return { identifier: 'ada@example.com', password: 'Password1', ...overrides };
}

describe('US-03 AuthService register as delegator', () => {
  it('Given a new email, When registering a delegator, Then a delegator profile is created', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto({ account_type: 'delegator' }));

    expect(prisma.delegators.create).toHaveBeenCalledWith({
      data: { user_id: 'user-1' },
    });
  });

  it('Given a new email, When registering a delegator, Then no collaborator profile is created', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto({ account_type: 'delegator' }));

    expect(prisma.collaborators.create).not.toHaveBeenCalled();
  });

  it('Given a new email, When registering a delegator, Then the account type is delegator', async () => {
    const { service } = setup();

    const result = await service.register(
      registerDto({ account_type: 'delegator' }),
    );

    expect(result.account_type).toBe('delegator');
  });
});

describe('US-04 AuthService register as collaborator', () => {
  it('Given a new email, When registering a collaborator, Then the account is created', async () => {
    const { service } = setup();

    const result = await service.register(registerDto());

    expect(result.message).toBe('Compte créé avec succès.');
  });

  it('Given a new email, When registering a collaborator, Then a collaborator profile is created', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto());

    expect(prisma.collaborators.create).toHaveBeenCalledWith({
      data: { user_id: 'user-1' },
    });
  });

  it('Given a new email, When registering, Then the password hash is not returned', async () => {
    const { service } = setup();

    const result = await service.register(registerDto());

    expect(result.user).not.toHaveProperty('password_hash');
  });

  it('Given a new email, When registering, Then the password is stored hashed', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto());

    expect(prisma.users.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        password_hash: expect.stringMatching(/^\$2[aby]\$12\$/),
      }),
    });
  });

  it('Given an email with spaces and capitals, When registering, Then the email is trimmed and lowercased', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto({ email: '  Ada@Example.COM ' }));

    expect(prisma.users.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ email: 'ada@example.com' }),
    });
  });

  it('Given no username, When registering, Then the username is stored as null', async () => {
    const { prisma, service } = setup();

    await service.register(registerDto({ username: undefined }));

    expect(prisma.users.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ username: null }),
    });
  });

  it('Given an email already used, When registering, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.users.findUnique.mockResolvedValue({ id: 'existing-user' });

    const attempt = service.register(registerDto());

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given an email already used, When registering, Then no user is created', async () => {
    const { prisma, service } = setup();
    prisma.users.findUnique.mockResolvedValue({ id: 'existing-user' });

    await service.register(registerDto()).catch(() => undefined);

    expect(prisma.users.create).not.toHaveBeenCalled();
  });
});

describe('US-05 AuthService login', () => {
  it('Given valid credentials, When logging in, Then the login succeeds', async () => {
    const { service } = setup();

    const result = await service.login(loginDto());

    expect(result.message).toBe('Connexion réussie.');
  });

  it('Given valid credentials, When logging in, Then a 64-character session token is returned', async () => {
    const { service } = setup();

    const result = await service.login(loginDto());

    expect(result.sessionToken).toMatch(/^[0-9a-f]{64}$/);
  });

  it('Given valid credentials, When logging in, Then only the token hash is stored', async () => {
    const { prisma, service } = setup();

    const result = await service.login(loginDto());
    const expectedHash = createHash('sha256')
      .update(result.sessionToken)
      .digest('hex');

    expect(prisma.sessions.create).toHaveBeenCalledWith({
      data: { login_attempt_id: 'attempt-1', token_hash: expectedHash },
    });
  });

  it('Given valid credentials, When logging in, Then the password hash is not returned', async () => {
    const { service } = setup();

    const result = await service.login(loginDto());

    expect(result.user).not.toHaveProperty('password_hash');
  });

  it('Given an identifier with capitals, When logging in, Then it is lowercased before the lookup', async () => {
    const { prisma, service } = setup();

    await service.login(loginDto({ identifier: '  Ada@Example.COM ' }));

    expect(prisma.users.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [{ email: 'ada@example.com' }, { username: 'ada@example.com' }],
      },
    });
  });

  it('Given an unknown account, When logging in, Then the credentials are refused', async () => {
    const { prisma, service } = setup();
    prisma.users.findFirst.mockResolvedValue(null);

    const attempt = service.login(loginDto());

    await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a suspended account, When logging in, Then access is forbidden', async () => {
    const { prisma, service } = setup();
    prisma.users.findFirst.mockResolvedValue({
      id: 'user-1',
      password_hash: PASSWORD_HASH,
      is_suspended: true,
    });

    const attempt = service.login(loginDto());

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a wrong password, When logging in, Then the credentials are refused', async () => {
    const { service } = setup();

    const attempt = service.login(loginDto({ password: 'Wrong-Password9' }));

    await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('Given a wrong password, When logging in, Then the failed attempt is recorded', async () => {
    const { prisma, service } = setup();

    await service
      .login(loginDto({ password: 'Wrong-Password9' }))
      .catch(() => undefined);

    expect(prisma.login_attempts.create).toHaveBeenCalledWith({
      data: { user_id: 'user-1' },
    });
  });

  it('Given five recent failures, When logging in, Then the account is temporarily locked', async () => {
    const { prisma, service } = setup();
    const recentFailure = { attempted_at: new Date() };
    prisma.login_attempts.findMany.mockResolvedValue(
      Array.from({ length: 5 }, () => recentFailure),
    );

    const attempt = service.login(loginDto());

    await expect(attempt).rejects.toMatchObject({ status: 429 });
  });

  it('Given five failures older than the lock period, When logging in, Then the login succeeds', async () => {
    const { prisma, service } = setup();
    const oldFailure = { attempted_at: new Date(Date.now() - 20 * 60 * 1000) };
    prisma.login_attempts.findMany.mockResolvedValue(
      Array.from({ length: 5 }, () => oldFailure),
    );

    const result = await service.login(loginDto());

    expect(result.message).toBe('Connexion réussie.');
  });
});
