import { vi } from 'vitest';

import type { CreateOfferDto } from './dto/create-offer.dto.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { UpdateOfferDto } from './dto/update-offer.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import { OffersController } from './offers.controller.js';
import type { OffersService } from './offers.service.js';

// Faux service : on vérifie seulement que le contrôleur lui passe les bonnes valeurs.
function setup() {
  const offersService = {
    create: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    findMyOffers: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    update: vi.fn().mockResolvedValue({ id: 'offer-1' }),
    remove: vi.fn().mockResolvedValue({ message: 'removed' }),
    createTask: vi.fn().mockResolvedValue({ id: 'task-1' }),
    findTasksByOffer: vi.fn().mockResolvedValue([]),
    updateTask: vi.fn().mockResolvedValue({ id: 'task-1' }),
    removeTask: vi.fn().mockResolvedValue({ message: 'removed' }),
  };
  const controller = new OffersController(offersService as unknown as OffersService);
  const request = { user: { id: 'delegator-1' } };
  return { offersService, controller, request };
}

describe('US-06 OffersController', () => {
  it('Given an offer form, When creating an offer, Then the service receives the form and the caller id', async () => {
    const { offersService, controller, request } = setup();
    const dto = { name: 'Offer' } as CreateOfferDto;

    await controller.create(dto, request);

    expect(offersService.create).toHaveBeenCalledWith(dto, 'delegator-1');
  });

  it('Given a connected delegator, When listing their offers, Then the service receives the caller id', async () => {
    const { offersService, controller, request } = setup();

    await controller.findMyOffers(request);

    expect(offersService.findMyOffers).toHaveBeenCalledWith('delegator-1');
  });

  it('Given an offer id, When reading the offer, Then the service result is returned', async () => {
    const { controller } = setup();

    const result = await controller.findOne('offer-1');

    expect(result).toEqual({ id: 'offer-1' });
  });

  it('Given changes to an offer, When updating it, Then the service receives the id, the caller id and the changes', async () => {
    const { offersService, controller, request } = setup();
    const dto = { name: 'New' } as UpdateOfferDto;

    await controller.update('offer-1', dto, request);

    expect(offersService.update).toHaveBeenCalledWith('offer-1', 'delegator-1', dto);
  });

  it('Given an offer id, When deleting the offer, Then the service receives the id and the caller id', async () => {
    const { offersService, controller, request } = setup();

    await controller.remove('offer-1', request);

    expect(offersService.remove).toHaveBeenCalledWith('offer-1', 'delegator-1');
  });
});

describe('US-07 OffersController tasks', () => {
  it('Given a task form, When creating a task, Then the service receives the offer id, the caller id and the form', async () => {
    const { offersService, controller, request } = setup();
    const dto = { name: 'Task' } as CreateTaskDto;

    await controller.createTask('offer-1', dto, request);

    expect(offersService.createTask).toHaveBeenCalledWith('offer-1', 'delegator-1', dto);
  });

  it('Given an offer id, When listing its tasks, Then the service receives the offer id', async () => {
    const { offersService, controller } = setup();

    await controller.findTasksByOffer('offer-1');

    expect(offersService.findTasksByOffer).toHaveBeenCalledWith('offer-1');
  });

  it('Given changes to a task, When updating it, Then the service receives both ids, the caller id and the changes', async () => {
    const { offersService, controller, request } = setup();
    const dto = { name: 'New' } as UpdateTaskDto;

    await controller.updateTask('offer-1', 'task-1', dto, request);

    expect(offersService.updateTask).toHaveBeenCalledWith('offer-1', 'task-1', 'delegator-1', dto);
  });

  it('Given a task id, When deleting the task, Then the service receives both ids and the caller id', async () => {
    const { offersService, controller, request } = setup();

    await controller.removeTask('offer-1', 'task-1', request);

    expect(offersService.removeTask).toHaveBeenCalledWith('offer-1', 'task-1', 'delegator-1');
  });
});
