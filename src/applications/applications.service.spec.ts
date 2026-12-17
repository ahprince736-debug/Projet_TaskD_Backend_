import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { vi } from 'vitest';

import type { PrismaService } from '../prisma/prisma.service.js';
import { ApplicationsService } from './applications.service.js';

const KEY = {
  collaborator_id_task_id: { collaborator_id: 'collab-1', task_id: 'task-1' },
};

// Fausse base de données : par défaut la tâche appartient à delegator-1 et la candidature est en attente.
function setup() {
  const prisma = {
    tasks: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'task-1',
        places_count: 2,
        offers: { delegator_id: 'delegator-1' },
      }),
    },
    collaborators: { findUnique: vi.fn().mockResolvedValue({ user_id: 'collab-1' }) },
    applications: {
      findUnique: vi.fn().mockResolvedValue({ status: 'sent' }),
      findMany: vi.fn().mockResolvedValue([{ task_id: 'task-1' }]),
      create: vi.fn().mockResolvedValue({ task_id: 'task-1' }),
      update: vi.fn().mockResolvedValue({ status: 'updated' }),
      count: vi.fn().mockResolvedValue(0),
    },
    $transaction: vi.fn(),
  };
  prisma.$transaction.mockImplementation(
    async (callback: (tx: unknown) => Promise<unknown>) => callback(prisma),
  );
  const service = new ApplicationsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('US-09 ApplicationsService create', () => {
  it('Given an unknown task, When applying, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.create('task-9', 'collab-1', {});

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a user who is not a collaborator, When applying, Then access is forbidden', async () => {
    const { prisma, service } = setup();
    prisma.collaborators.findUnique.mockResolvedValue(null);

    const attempt = service.create('task-1', 'user-9', {});

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given an existing application, When applying again, Then a conflict is raised', async () => {
    const { service } = setup();

    const attempt = service.create('task-1', 'collab-1', {});

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a motivation message, When applying, Then the message is trimmed and stored', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue(null);

    await service.create('task-1', 'collab-1', { motivation_message: ' I am ready ' });

    expect(prisma.applications.create).toHaveBeenCalledWith({
      data: { collaborator_id: 'collab-1', task_id: 'task-1', motivation_message: 'I am ready' },
    });
  });

  it('Given no motivation message, When applying, Then the message is stored as null', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue(null);

    await service.create('task-1', 'collab-1', {});

    expect(prisma.applications.create).toHaveBeenCalledWith({
      data: { collaborator_id: 'collab-1', task_id: 'task-1', motivation_message: null },
    });
  });
});

describe('US-09 ApplicationsService findByTask', () => {
  it('Given an unknown task, When listing its applications, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.findByTask('task-9', 'delegator-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a task of another delegator, When listing its applications, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.findByTask('task-1', 'delegator-2');

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given the owner of the task, When listing its applications, Then they are read newest first', async () => {
    const { prisma, service } = setup();

    await service.findByTask('task-1', 'delegator-1');

    expect(prisma.applications.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { task_id: 'task-1' },
        orderBy: { applied_at: 'desc' },
      }),
    );
  });
});

describe('US-09 ApplicationsService accept', () => {
  it('Given an unknown task, When accepting an application, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.accept('task-9', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Cette tâche n’existe pas.');
  });

  it('Given a task of another delegator, When accepting an application, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.accept('task-1', 'collab-1', 'delegator-2', {});

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given an unknown application, When accepting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue(null);

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Cette candidature n’existe pas.');
  });

  it('Given an application that is not pending, When accepting it, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue({ status: 'rejected' });

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('en attente peut être acceptée');
  });

  it('Given all places already taken, When accepting an application, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.count.mockResolvedValue(2);

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('places disponibles');
  });

  it('Given a pending application and a free place, When accepting it with an amount, Then it is selected with that amount', async () => {
    const { prisma, service } = setup();

    await service.accept('task-1', 'collab-1', 'delegator-1', { agreed_amount: '2500' });

    expect(prisma.applications.update).toHaveBeenCalledWith({
      where: KEY,
      data: { status: 'selected', decided_at: expect.any(Date), agreed_amount: BigInt(2500) },
    });
  });

  it('Given a pending application and a free place, When accepting it without amount, Then the amount is null', async () => {
    const { prisma, service } = setup();

    await service.accept('task-1', 'collab-1', 'delegator-1', {});

    expect(prisma.applications.update).toHaveBeenCalledWith({
      where: KEY,
      data: expect.objectContaining({ status: 'selected', agreed_amount: null }),
    });
  });

  it('Given an acceptance, When running it, Then a serializable transaction is requested', async () => {
    const { prisma, service } = setup();

    await service.accept('task-1', 'collab-1', 'delegator-1', {});

    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'Serializable',
    });
  });

  it('Given a concurrent transaction conflict, When accepting an application, Then a retry message is raised', async () => {
    const { prisma, service } = setup();
    prisma.$transaction.mockRejectedValue(Object.assign(new Error('conflict'), { code: 'P2034' }));

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Veuillez réessayer');
  });

  it('Given an unexpected database error, When accepting an application, Then the error is passed on unchanged', async () => {
    const { prisma, service } = setup();
    const failure = new Error('database down');
    prisma.$transaction.mockRejectedValue(failure);

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toBe(failure);
  });

  it('Given a failure that is not an object, When accepting an application, Then it is passed on unchanged', async () => {
    const { prisma, service } = setup();
    prisma.$transaction.mockRejectedValue('boom');

    const attempt = service.accept('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toBe('boom');
  });
});

describe('US-09 ApplicationsService reject', () => {
  it('Given an unknown task, When rejecting an application, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.reject('task-9', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Cette tâche n’existe pas.');
  });

  it('Given a task of another delegator, When rejecting an application, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.reject('task-1', 'collab-1', 'delegator-2', {});

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given an unknown application, When rejecting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue(null);

    const attempt = service.reject('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Cette candidature n’existe pas.');
  });

  it('Given an already accepted application, When rejecting it, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue({ status: 'selected' });

    const attempt = service.reject('task-1', 'collab-1', 'delegator-1', {});

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a rejection reason, When rejecting an application, Then the reason is trimmed and stored', async () => {
    const { prisma, service } = setup();

    await service.reject('task-1', 'collab-1', 'delegator-1', { rejection_reason: ' Not enough experience ' });

    expect(prisma.applications.update).toHaveBeenCalledWith({
      where: KEY,
      data: { status: 'rejected', decided_at: expect.any(Date), rejection_reason: 'Not enough experience' },
    });
  });

  it('Given no rejection reason, When rejecting an application, Then the reason is stored as null', async () => {
    const { prisma, service } = setup();

    await service.reject('task-1', 'collab-1', 'delegator-1', {});

    expect(prisma.applications.update).toHaveBeenCalledWith({
      where: KEY,
      data: expect.objectContaining({ rejection_reason: null }),
    });
  });
});

describe('US-09 ApplicationsService withdraw', () => {
  it('Given an unknown application, When withdrawing it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue(null);

    const attempt = service.withdraw('task-1', 'collab-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an application that is not pending, When withdrawing it, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.applications.findUnique.mockResolvedValue({ status: 'selected' });

    const attempt = service.withdraw('task-1', 'collab-1');

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a pending application, When withdrawing it, Then it is marked as withdrawn', async () => {
    const { prisma, service } = setup();

    await service.withdraw('task-1', 'collab-1');

    expect(prisma.applications.update).toHaveBeenCalledWith({
      where: KEY,
      data: { status: 'withdrawn', withdrawn_at: expect.any(Date) },
    });
  });
});

describe('US-09 ApplicationsService findMyApplications', () => {
  it('Given a collaborator, When listing their applications, Then they are read newest first', async () => {
    const { prisma, service } = setup();

    await service.findMyApplications('collab-1');

    expect(prisma.applications.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { collaborator_id: 'collab-1' },
        orderBy: { applied_at: 'desc' },
      }),
    );
  });
});
