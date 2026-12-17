import { vi } from 'vitest';

import { CvController } from './cv.controller.js';
import type { CvService } from './cv.service.js';
import type { AddCvSkillDto } from './dto/add-cv-skill.dto.js';
import type { CreateCvDto } from './dto/create-cv.dto.js';
import type { CreateExperienceDto } from './dto/create-experience.dto.js';
import type { UpdateCvDto } from './dto/update-cv.dto.js';
import type { UpdateExperienceDto } from './dto/update-experience.dto.js';

// Faux service : on vérifie seulement que le contrôleur lui passe les bonnes valeurs.
function setup() {
  const cvService = {
    create: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    createExperience: vi.fn().mockResolvedValue({}),
    findMyExperiences: vi.fn().mockResolvedValue([]),
    updateExperience: vi.fn().mockResolvedValue({}),
    deleteExperience: vi.fn().mockResolvedValue({}),
    addSkill: vi.fn().mockResolvedValue({}),
    findMySkills: vi.fn().mockResolvedValue([]),
    removeSkill: vi.fn().mockResolvedValue({}),
    findAvailableSkills: vi.fn().mockResolvedValue([{ id: 'skill-1' }]),
    findMyCv: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    updateMyCv: vi.fn().mockResolvedValue({}),
    deleteMyCv: vi.fn().mockResolvedValue({}),
  };
  const controller = new CvController(cvService as unknown as CvService);
  const request = { user: { id: 'user-1' } };
  return { cvService, controller, request };
}

describe('US-08 CvController', () => {
  it('Given a CV form, When creating a CV, Then the service receives the caller id and the form', async () => {
    const { cvService, controller, request } = setup();
    const dto = { function: 'Dev' } as CreateCvDto;

    await controller.create(request, dto);

    expect(cvService.create).toHaveBeenCalledWith('user-1', dto);
  });

  it('Given an experience form, When adding an experience, Then the service receives the caller id and the form', async () => {
    const { cvService, controller, request } = setup();
    const dto = { name: 'Acme' } as CreateExperienceDto;

    await controller.createExperience(request, dto);

    expect(cvService.createExperience).toHaveBeenCalledWith('user-1', dto);
  });

  it('Given a connected collaborator, When listing experiences, Then the service receives the caller id', async () => {
    const { cvService, controller, request } = setup();

    await controller.findMyExperiences(request);

    expect(cvService.findMyExperiences).toHaveBeenCalledWith('user-1');
  });

  it('Given changes to an experience, When updating it, Then the service receives the caller id, the id and the changes', async () => {
    const { cvService, controller, request } = setup();
    const dto = { name: 'New' } as UpdateExperienceDto;

    await controller.updateExperience(request, 'exp-1', dto);

    expect(cvService.updateExperience).toHaveBeenCalledWith('user-1', 'exp-1', dto);
  });

  it('Given an experience id, When deleting it, Then the service receives the caller id and the id', async () => {
    const { cvService, controller, request } = setup();

    await controller.deleteExperience(request, 'exp-1');

    expect(cvService.deleteExperience).toHaveBeenCalledWith('user-1', 'exp-1');
  });

  it('Given a skill form, When adding a skill, Then the service receives the caller id and the form', async () => {
    const { cvService, controller, request } = setup();
    const dto = { skill_id: 'skill-1' } as AddCvSkillDto;

    await controller.addSkill(request, dto);

    expect(cvService.addSkill).toHaveBeenCalledWith('user-1', dto);
  });

  it('Given a connected collaborator, When listing skills, Then the service receives the caller id', async () => {
    const { cvService, controller, request } = setup();

    await controller.findMySkills(request);

    expect(cvService.findMySkills).toHaveBeenCalledWith('user-1');
  });

  it('Given a skill id, When removing the skill, Then the service receives the caller id and the id', async () => {
    const { cvService, controller, request } = setup();

    await controller.removeSkill(request, 'skill-1');

    expect(cvService.removeSkill).toHaveBeenCalledWith('user-1', 'skill-1');
  });

  it('Given the skills catalogue, When listing available skills, Then the service result is returned', async () => {
    const { controller } = setup();

    const result = await controller.findAvailableSkills();

    expect(result).toEqual([{ id: 'skill-1' }]);
  });

  it('Given a connected collaborator, When reading the CV, Then the service receives the caller id', async () => {
    const { cvService, controller, request } = setup();

    await controller.findMyCv(request);

    expect(cvService.findMyCv).toHaveBeenCalledWith('user-1');
  });

  it('Given changes to the CV, When updating it, Then the service receives the caller id and the changes', async () => {
    const { cvService, controller, request } = setup();
    const dto = { function: 'Lead' } as UpdateCvDto;

    await controller.updateMyCv(request, dto);

    expect(cvService.updateMyCv).toHaveBeenCalledWith('user-1', dto);
  });

  it('Given a connected collaborator, When deleting the CV, Then the service receives the caller id', async () => {
    const { cvService, controller, request } = setup();

    await controller.deleteMyCv(request);

    expect(cvService.deleteMyCv).toHaveBeenCalledWith('user-1');
  });
});
