import { vi } from 'vitest';

import { ApplicationsController } from './applications.controller.js';
import type { ApplicationsService } from './applications.service.js';
import type { AcceptApplicationDto } from './dto/accept-application.dto.js';
import type { CreateApplicationDto } from './dto/create-application.dto.js';
import type { RejectApplicationDto } from './dto/reject-application.dto.js';

// Faux service : on vérifie seulement que le contrôleur lui passe les bonnes valeurs.
function setup() {
  const applicationsService = {
    create: vi.fn().mockResolvedValue({}),
    findByTask: vi.fn().mockResolvedValue([]),
    accept: vi.fn().mockResolvedValue({}),
    reject: vi.fn().mockResolvedValue({}),
    withdraw: vi.fn().mockResolvedValue({}),
    findMyApplications: vi.fn().mockResolvedValue([]),
  };
  const controller = new ApplicationsController(
    applicationsService as unknown as ApplicationsService,
  );
  const request = { user: { id: 'user-1' } };
  return { applicationsService, controller, request };
}

describe('US-09 ApplicationsController', () => {
  it('Given an application form, When applying to a task, Then the service receives the task, the caller and the form', async () => {
    const { applicationsService, controller, request } = setup();
    const dto = { motivation_message: 'Hi' } as CreateApplicationDto;

    await controller.create('task-1', dto, request);

    expect(applicationsService.create).toHaveBeenCalledWith('task-1', 'user-1', dto);
  });

  it('Given a task id, When listing its applications, Then the service receives the task and the caller', async () => {
    const { applicationsService, controller, request } = setup();

    await controller.findByTask('task-1', request);

    expect(applicationsService.findByTask).toHaveBeenCalledWith('task-1', 'user-1');
  });

  it('Given a collaborator id, When accepting their application, Then the service receives every id and the form', async () => {
    const { applicationsService, controller, request } = setup();
    const dto = { agreed_amount: '100' } as AcceptApplicationDto;

    await controller.accept('task-1', 'collab-1', dto, request);

    expect(applicationsService.accept).toHaveBeenCalledWith('task-1', 'collab-1', 'user-1', dto);
  });

  it('Given a collaborator id, When rejecting their application, Then the service receives every id and the form', async () => {
    const { applicationsService, controller, request } = setup();
    const dto = { rejection_reason: 'No' } as RejectApplicationDto;

    await controller.reject('task-1', 'collab-1', dto, request);

    expect(applicationsService.reject).toHaveBeenCalledWith('task-1', 'collab-1', 'user-1', dto);
  });

  it('Given a task id, When withdrawing an application, Then the service receives the task and the caller', async () => {
    const { applicationsService, controller, request } = setup();

    await controller.withdraw('task-1', request);

    expect(applicationsService.withdraw).toHaveBeenCalledWith('task-1', 'user-1');
  });

  it('Given a connected collaborator, When listing their applications, Then the service receives the caller id', async () => {
    const { applicationsService, controller, request } = setup();

    await controller.findMyApplications(request);

    expect(applicationsService.findMyApplications).toHaveBeenCalledWith('user-1');
  });
});
