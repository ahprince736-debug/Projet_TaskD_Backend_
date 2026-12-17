import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { vi } from 'vitest';

import type { PrismaService } from '../prisma/prisma.service.js';
import type { CreateOfferDto } from './dto/create-offer.dto.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import { OffersService } from './offers.service.js';

const big = (value: number) => BigInt(value);

function offerRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'offer-1',
    delegator_id: 'delegator-1',
    name: 'Website redesign',
    min_budget: big(1000),
    max_budget: big(5000),
    currency: 'XOF',
    description: null,
    ...overrides,
  };
}

function taskRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'task-1',
    offer_id: 'offer-1',
    name: 'Design the logo',
    min_budget: big(100),
    max_budget: big(500),
    ...overrides,
  };
}

function offerDto(overrides: Partial<CreateOfferDto> = {}): CreateOfferDto {
  return { name: '  Website redesign ', min_budget: '1000', max_budget: '5000', ...overrides };
}

function taskDto(overrides: Partial<CreateTaskDto> = {}): CreateTaskDto {
  return {
    name: ' Design the logo ',
    description: ' Make it simple ',
    deadline: '2026-12-31T00:00:00.000Z',
    required_level: ' junior ',
    min_budget: '100',
    max_budget: '500',
    ...overrides,
  };
}

// Fausse base de données : aucune connexion réelle, seulement des réponses connues.
function setup() {
  const prisma = {
    delegators: { findUnique: vi.fn().mockResolvedValue({ user_id: 'delegator-1' }) },
    offers: {
      findUnique: vi.fn().mockResolvedValue(offerRow()),
      findMany: vi.fn().mockResolvedValue([offerRow()]),
      create: vi.fn().mockImplementation(async ({ data }) => ({ id: 'offer-1', ...data })),
      update: vi.fn().mockImplementation(async ({ data }) => offerRow(data)),
      delete: vi.fn().mockResolvedValue({}),
    },
    tasks: {
      findUnique: vi.fn().mockResolvedValue(taskRow()),
      findMany: vi.fn().mockResolvedValue([taskRow()]),
      create: vi.fn().mockImplementation(async ({ data }) => ({ id: 'task-1', ...data })),
      update: vi.fn().mockImplementation(async ({ data }) => taskRow(data)),
      delete: vi.fn().mockResolvedValue({}),
    },
  };
  const service = new OffersService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('US-06 OffersService create', () => {
  it('Given a minimum budget above the maximum, When creating an offer, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.create(offerDto({ min_budget: '9000' }), 'delegator-1');

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a user who is not a delegator, When creating an offer, Then access is forbidden', async () => {
    const { prisma, service } = setup();
    prisma.delegators.findUnique.mockResolvedValue(null);

    const attempt = service.create(offerDto(), 'user-9');

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a valid offer, When creating it, Then the name is trimmed and the currency defaults to XOF', async () => {
    const { prisma, service } = setup();

    await service.create(offerDto(), 'delegator-1');

    expect(prisma.offers.create).toHaveBeenCalledWith({
      data: {
        name: 'Website redesign',
        min_budget: big(1000),
        max_budget: big(5000),
        currency: 'XOF',
        description: null,
        delegator_id: 'delegator-1',
      },
    });
  });

  it('Given a lowercase currency and a description, When creating an offer, Then the currency is uppercased and the description trimmed', async () => {
    const { prisma, service } = setup();

    await service.create(offerDto({ currency: 'eur', description: ' Details ' }), 'delegator-1');

    expect(prisma.offers.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ currency: 'EUR', description: 'Details' }),
    });
  });

  it('Given a valid offer, When creating it, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.create(offerDto(), 'delegator-1');

    expect(result.max_budget).toBe('5000');
  });
});

describe('US-06 OffersService read', () => {
  it('Given a delegator, When listing their offers, Then the lookup is filtered on that delegator', async () => {
    const { prisma, service } = setup();

    await service.findMyOffers('delegator-1');

    expect(prisma.offers.findMany).toHaveBeenCalledWith({
      where: { delegator_id: 'delegator-1' },
      orderBy: { created_at: 'desc' },
    });
  });

  it('Given stored offers, When listing them, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.findMyOffers('delegator-1');

    expect(result[0].min_budget).toBe('1000');
  });

  it('Given an existing offer, When reading it, Then its budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.findOne('offer-1');

    expect(result.min_budget).toBe('1000');
  });

  it('Given an unknown offer, When reading it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.findOne('offer-9');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('US-06 OffersService update', () => {
  it('Given an unknown offer, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.update('offer-9', 'delegator-1', {});

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an offer owned by someone else, When updating it, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.update('offer-1', 'delegator-2', { name: 'x' });

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a new minimum above the stored maximum, When updating, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.update('offer-1', 'delegator-1', { min_budget: '9000' });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a new maximum below the stored minimum, When updating, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.update('offer-1', 'delegator-1', { max_budget: '10' });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given only a name, When updating, Then only the name is sent to the database', async () => {
    const { prisma, service } = setup();

    await service.update('offer-1', 'delegator-1', { name: ' New name ' });

    expect(prisma.offers.update).toHaveBeenCalledWith({
      where: { id: 'offer-1' },
      data: { name: 'New name' },
    });
  });

  it('Given every field, When updating, Then all of them are normalized and sent', async () => {
    const { prisma, service } = setup();
    const changes = {
      name: ' Renamed ',
      min_budget: '2000',
      max_budget: '4000',
      currency: 'usd',
      description: ' New text ',
    };

    await service.update('offer-1', 'delegator-1', changes);

    expect(prisma.offers.update).toHaveBeenCalledWith({
      where: { id: 'offer-1' },
      data: {
        name: 'Renamed',
        min_budget: big(2000),
        max_budget: big(4000),
        currency: 'USD',
        description: 'New text',
      },
    });
  });

  it('Given a blank description, When updating, Then the description is stored as null', async () => {
    const { prisma, service } = setup();

    await service.update('offer-1', 'delegator-1', { description: '   ' });

    expect(prisma.offers.update).toHaveBeenCalledWith({
      where: { id: 'offer-1' },
      data: { description: null },
    });
  });

  it('Given a valid update, When updating, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.update('offer-1', 'delegator-1', { name: 'x' });

    expect(result.max_budget).toBe('5000');
  });
});

describe('US-06 OffersService remove', () => {
  it('Given an unknown offer, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.remove('offer-9', 'delegator-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an offer owned by someone else, When deleting it, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.remove('offer-1', 'delegator-2');

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given an offer owned by the caller, When deleting it, Then it is removed', async () => {
    const { prisma, service } = setup();

    await service.remove('offer-1', 'delegator-1');

    expect(prisma.offers.delete).toHaveBeenCalledWith({ where: { id: 'offer-1' } });
  });

  it('Given an offer owned by the caller, When deleting it, Then a confirmation message is returned', async () => {
    const { service } = setup();

    const result = await service.remove('offer-1', 'delegator-1');

    expect(result.message).toContain('supprimée');
  });
});

describe('US-07 OffersService createTask', () => {
  it('Given an unknown offer, When adding a task, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.createTask('offer-9', 'delegator-1', taskDto());

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an offer owned by someone else, When adding a task, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.createTask('offer-1', 'delegator-2', taskDto());

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a minimum budget above the maximum, When adding a task, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.createTask('offer-1', 'delegator-1', taskDto({ min_budget: '900' }));

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a valid task without places count, When adding it, Then it is stored trimmed with one place', async () => {
    const { prisma, service } = setup();

    await service.createTask('offer-1', 'delegator-1', taskDto());

    expect(prisma.tasks.create).toHaveBeenCalledWith({
      data: {
        name: 'Design the logo',
        description: 'Make it simple',
        deadline: new Date('2026-12-31T00:00:00.000Z'),
        min_budget: big(100),
        max_budget: big(500),
        required_level: 'junior',
        places_count: 1,
        offer_id: 'offer-1',
      },
    });
  });

  it('Given a places count, When adding a task, Then that count is kept', async () => {
    const { prisma, service } = setup();

    await service.createTask('offer-1', 'delegator-1', taskDto({ places_count: 3 }));

    expect(prisma.tasks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ places_count: 3 }),
    });
  });

  it('Given a valid task, When adding it, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.createTask('offer-1', 'delegator-1', taskDto());

    expect(result.min_budget).toBe('100');
  });
});

describe('US-07 OffersService findTasksByOffer', () => {
  it('Given an unknown offer, When listing its tasks, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.findTasksByOffer('offer-9');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an existing offer, When listing its tasks, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.findTasksByOffer('offer-1');

    expect(result[0].max_budget).toBe('500');
  });
});

describe('US-07 OffersService updateTask', () => {
  it('Given an unknown task, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.updateTask('offer-1', 'task-9', 'delegator-1', {});

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a task of another offer, When updating it, Then a not-found error is raised', async () => {
    const { service } = setup();

    const attempt = service.updateTask('offer-2', 'task-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('n’appartient pas à cette offre');
  });

  it('Given a task whose offer no longer exists, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.updateTask('offer-1', 'task-1', 'delegator-1', {});

    await expect(attempt).rejects.toThrow('Cette offre n’existe pas.');
  });

  it('Given an offer owned by someone else, When updating a task, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.updateTask('offer-1', 'task-1', 'delegator-2', {});

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a new minimum above the stored maximum, When updating a task, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.updateTask('offer-1', 'task-1', 'delegator-1', { min_budget: '900' });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given a new maximum below the stored minimum, When updating a task, Then the request is rejected', async () => {
    const { service } = setup();

    const attempt = service.updateTask('offer-1', 'task-1', 'delegator-1', { max_budget: '10' });

    await expect(attempt).rejects.toBeInstanceOf(BadRequestException);
  });

  it('Given only a name, When updating a task, Then only the name is sent to the database', async () => {
    const { prisma, service } = setup();

    await service.updateTask('offer-1', 'task-1', 'delegator-1', { name: ' New ' });

    expect(prisma.tasks.update).toHaveBeenCalledWith({
      where: { id: 'task-1' },
      data: { name: 'New' },
    });
  });

  it('Given every field, When updating a task, Then all of them are normalized and sent', async () => {
    const { prisma, service } = setup();
    const changes = {
      name: ' Renamed ',
      description: ' Text ',
      deadline: '2027-01-15T00:00:00.000Z',
      min_budget: '200',
      max_budget: '400',
      required_level: ' senior ',
      places_count: 2,
    };

    await service.updateTask('offer-1', 'task-1', 'delegator-1', changes);

    expect(prisma.tasks.update).toHaveBeenCalledWith({
      where: { id: 'task-1' },
      data: {
        name: 'Renamed',
        description: 'Text',
        deadline: new Date('2027-01-15T00:00:00.000Z'),
        min_budget: big(200),
        max_budget: big(400),
        required_level: 'senior',
        places_count: 2,
      },
    });
  });

  it('Given a valid update, When updating a task, Then the budgets are returned as strings', async () => {
    const { service } = setup();

    const result = await service.updateTask('offer-1', 'task-1', 'delegator-1', { name: 'x' });

    expect(result.max_budget).toBe('500');
  });
});

describe('US-07 OffersService removeTask', () => {
  it('Given an unknown task, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.tasks.findUnique.mockResolvedValue(null);

    const attempt = service.removeTask('offer-1', 'task-9', 'delegator-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a task of another offer, When deleting it, Then a not-found error is raised', async () => {
    const { service } = setup();

    const attempt = service.removeTask('offer-2', 'task-1', 'delegator-1');

    await expect(attempt).rejects.toThrow('n’appartient pas à cette offre');
  });

  it('Given a task whose offer no longer exists, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.offers.findUnique.mockResolvedValue(null);

    const attempt = service.removeTask('offer-1', 'task-1', 'delegator-1');

    await expect(attempt).rejects.toThrow('Cette offre n’existe pas.');
  });

  it('Given an offer owned by someone else, When deleting a task, Then access is forbidden', async () => {
    const { service } = setup();

    const attempt = service.removeTask('offer-1', 'task-1', 'delegator-2');

    await expect(attempt).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('Given a task of the caller, When deleting it, Then it is removed', async () => {
    const { prisma, service } = setup();

    await service.removeTask('offer-1', 'task-1', 'delegator-1');

    expect(prisma.tasks.delete).toHaveBeenCalledWith({ where: { id: 'task-1' } });
  });

  it('Given a task of the caller, When deleting it, Then a confirmation message is returned', async () => {
    const { service } = setup();

    const result = await service.removeTask('offer-1', 'task-1', 'delegator-1');

    expect(result.message).toContain('supprimée');
  });
});
