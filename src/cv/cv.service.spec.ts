import { ConflictException, NotFoundException } from '@nestjs/common';
import { vi } from 'vitest';

import type { PrismaService } from '../prisma/prisma.service.js';
import { CvService } from './cv.service.js';
import type { UpdateCvDto } from './dto/update-cv.dto.js';
import type { UpdateExperienceDto } from './dto/update-experience.dto.js';

const SKILL_ID = '3f2b8c1e-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

// Fausse base de données : par défaut le collaborateur a un CV, une expérience et une compétence.
function setup() {
  const prisma = {
    collaborators: { findUnique: vi.fn().mockResolvedValue({ user_id: 'user-1' }) },
    cvs: {
      findUnique: vi.fn().mockResolvedValue({ id: 'cv-1', collaborator_id: 'user-1' }),
      create: vi.fn().mockResolvedValue({ id: 'cv-1' }),
      update: vi.fn().mockResolvedValue({ id: 'cv-1' }),
      delete: vi.fn().mockResolvedValue({ id: 'cv-1' }),
    },
    experiences: {
      create: vi.fn().mockResolvedValue({ id: 'exp-1' }),
      findMany: vi.fn().mockResolvedValue([{ id: 'exp-1' }]),
      findUnique: vi.fn().mockResolvedValue({ id: 'exp-1', cv_id: 'cv-1' }),
      update: vi.fn().mockResolvedValue({ id: 'exp-1' }),
      delete: vi.fn().mockResolvedValue({ id: 'exp-1' }),
    },
    skills: {
      findUnique: vi.fn().mockResolvedValue({ id: SKILL_ID }),
      findMany: vi.fn().mockResolvedValue([{ id: SKILL_ID }]),
    },
    cv_skills: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ cv_id: 'cv-1' }),
      findMany: vi.fn().mockResolvedValue([{ cv_id: 'cv-1' }]),
      delete: vi.fn().mockResolvedValue({ cv_id: 'cv-1' }),
    },
  };
  const service = new CvService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('US-08 CvService create', () => {
  it('Given a user without collaborator profile, When creating a CV, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.collaborators.findUnique.mockResolvedValue(null);
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.create('user-1', { function: 'Developer' });

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a collaborator who already has a CV, When creating a CV, Then a conflict is raised', async () => {
    const { service } = setup();

    const attempt = service.create('user-1', { function: 'Developer' });

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a collaborator without CV, When creating one with a biography, Then the values are trimmed', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    await service.create('user-1', { function: ' Developer ', biography: ' Bio ' });

    expect(prisma.cvs.create).toHaveBeenCalledWith({
      data: { function: 'Developer', biography: 'Bio', collaborator_id: 'user-1' },
    });
  });

  it('Given a collaborator without CV, When creating one without biography, Then the biography is null', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    await service.create('user-1', { function: 'Developer' });

    expect(prisma.cvs.create).toHaveBeenCalledWith({
      data: { function: 'Developer', biography: null, collaborator_id: 'user-1' },
    });
  });
});

describe('US-08 CvService experiences', () => {
  it('Given no CV, When adding an experience, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.createExperience('user-1', { name: 'Acme', start_date: '2024-01-01' });

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a complete experience, When adding it, Then dates are converted and text is trimmed', async () => {
    const { prisma, service } = setup();
    const form = { name: ' Acme ', start_date: '2024-01-01', end_date: '2024-06-30', activity: ' Dev ' };

    await service.createExperience('user-1', form);

    expect(prisma.experiences.create).toHaveBeenCalledWith({
      data: {
        name: 'Acme',
        start_date: new Date('2024-01-01'),
        end_date: new Date('2024-06-30'),
        activity: 'Dev',
        cv_id: 'cv-1',
      },
    });
  });

  it('Given an experience without end date and activity, When adding it, Then both are stored as null', async () => {
    const { prisma, service } = setup();

    await service.createExperience('user-1', { name: 'Acme', start_date: '2024-01-01' });

    expect(prisma.experiences.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ end_date: null, activity: null }),
    });
  });

  it('Given no CV, When listing experiences, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.findMyExperiences('user-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a CV, When listing experiences, Then they are read newest first', async () => {
    const { prisma, service } = setup();

    await service.findMyExperiences('user-1');

    expect(prisma.experiences.findMany).toHaveBeenCalledWith({
      where: { cv_id: 'cv-1' },
      orderBy: { start_date: 'desc' },
    });
  });

  it('Given no CV, When updating an experience, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.updateExperience('user-1', 'exp-1', {});

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an unknown experience, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.experiences.findUnique.mockResolvedValue(null);

    const attempt = service.updateExperience('user-1', 'exp-9', {});

    await expect(attempt).rejects.toThrow('Expérience introuvable.');
  });

  it('Given an experience of another CV, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.experiences.findUnique.mockResolvedValue({ id: 'exp-1', cv_id: 'cv-2' });

    const attempt = service.updateExperience('user-1', 'exp-1', {});

    await expect(attempt).rejects.toThrow('Expérience introuvable.');
  });

  it('Given every field, When updating an experience, Then dates are converted and text is trimmed', async () => {
    const { prisma, service } = setup();
    const changes = { name: ' New ', start_date: '2024-02-01', end_date: '2024-07-01', activity: ' Text ' };

    await service.updateExperience('user-1', 'exp-1', changes);

    expect(prisma.experiences.update).toHaveBeenCalledWith({
      where: { id: 'exp-1' },
      data: {
        name: 'New',
        start_date: new Date('2024-02-01'),
        end_date: new Date('2024-07-01'),
        activity: 'Text',
      },
    });
  });

  it('Given a null end date, When updating an experience, Then the end date is removed', async () => {
    const { prisma, service } = setup();
    const changes = { end_date: null } as unknown as UpdateExperienceDto;

    await service.updateExperience('user-1', 'exp-1', changes);

    expect(prisma.experiences.update).toHaveBeenCalledWith({
      where: { id: 'exp-1' },
      data: expect.objectContaining({ end_date: null }),
    });
  });

  it('Given an empty change, When updating an experience, Then nothing is modified', async () => {
    const { prisma, service } = setup();

    await service.updateExperience('user-1', 'exp-1', {});

    expect(prisma.experiences.update).toHaveBeenCalledWith({
      where: { id: 'exp-1' },
      data: {},
    });
  });

  it('Given no CV, When deleting an experience, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.deleteExperience('user-1', 'exp-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given an unknown experience, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.experiences.findUnique.mockResolvedValue(null);

    const attempt = service.deleteExperience('user-1', 'exp-9');

    await expect(attempt).rejects.toThrow('Expérience introuvable.');
  });

  it('Given an experience of another CV, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.experiences.findUnique.mockResolvedValue({ id: 'exp-1', cv_id: 'cv-2' });

    const attempt = service.deleteExperience('user-1', 'exp-1');

    await expect(attempt).rejects.toThrow('Expérience introuvable.');
  });

  it('Given an experience of the caller, When deleting it, Then it is removed', async () => {
    const { prisma, service } = setup();

    await service.deleteExperience('user-1', 'exp-1');

    expect(prisma.experiences.delete).toHaveBeenCalledWith({ where: { id: 'exp-1' } });
  });
});

describe('US-08 CvService skills', () => {
  it('Given no CV, When adding a skill, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.addSkill('user-1', { skill_id: SKILL_ID });

    await expect(attempt).rejects.toThrow('CV introuvable.');
  });

  it('Given an unknown skill, When adding it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.skills.findUnique.mockResolvedValue(null);

    const attempt = service.addSkill('user-1', { skill_id: SKILL_ID });

    await expect(attempt).rejects.toThrow('Compétence introuvable.');
  });

  it('Given a skill already in the CV, When adding it, Then a conflict is raised', async () => {
    const { prisma, service } = setup();
    prisma.cv_skills.findUnique.mockResolvedValue({ cv_id: 'cv-1' });

    const attempt = service.addSkill('user-1', { skill_id: SKILL_ID });

    await expect(attempt).rejects.toBeInstanceOf(ConflictException);
  });

  it('Given a new skill with a function, When adding it, Then the function is trimmed', async () => {
    const { prisma, service } = setup();

    await service.addSkill('user-1', { skill_id: SKILL_ID, function: ' Lead ' });

    expect(prisma.cv_skills.create).toHaveBeenCalledWith({
      data: { cv_id: 'cv-1', skill_id: SKILL_ID, function: 'Lead' },
      include: { skills: true },
    });
  });

  it('Given a new skill without function, When adding it, Then the function is null', async () => {
    const { prisma, service } = setup();

    await service.addSkill('user-1', { skill_id: SKILL_ID });

    expect(prisma.cv_skills.create).toHaveBeenCalledWith({
      data: { cv_id: 'cv-1', skill_id: SKILL_ID, function: null },
      include: { skills: true },
    });
  });

  it('Given no CV, When listing skills, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.findMySkills('user-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a CV, When listing skills, Then the skills of that CV are read', async () => {
    const { prisma, service } = setup();

    await service.findMySkills('user-1');

    expect(prisma.cv_skills.findMany).toHaveBeenCalledWith({
      where: { cv_id: 'cv-1' },
      include: { skills: true },
    });
  });

  it('Given no CV, When removing a skill, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.removeSkill('user-1', SKILL_ID);

    await expect(attempt).rejects.toThrow('CV introuvable.');
  });

  it('Given a skill absent from the CV, When removing it, Then a not-found error is raised', async () => {
    const { service } = setup();

    const attempt = service.removeSkill('user-1', SKILL_ID);

    await expect(attempt).rejects.toThrow('n’est pas présente dans ton CV');
  });

  it('Given a skill present in the CV, When removing it, Then it is deleted', async () => {
    const { prisma, service } = setup();
    prisma.cv_skills.findUnique.mockResolvedValue({ cv_id: 'cv-1' });

    await service.removeSkill('user-1', SKILL_ID);

    expect(prisma.cv_skills.delete).toHaveBeenCalledWith({
      where: { cv_id_skill_id: { cv_id: 'cv-1', skill_id: SKILL_ID } },
    });
  });

  it('Given the skills catalogue, When listing available skills, Then they are sorted by name', async () => {
    const { prisma, service } = setup();

    await service.findAvailableSkills();

    expect(prisma.skills.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
  });
});

describe('US-08 CvService own CV', () => {
  it('Given no CV, When reading it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.findMyCv('user-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a CV, When reading it, Then the CV is returned', async () => {
    const { service } = setup();

    const result = await service.findMyCv('user-1');

    expect(result.id).toBe('cv-1');
  });

  it('Given no CV, When updating it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.updateMyCv('user-1', {});

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given new values, When updating the CV, Then the text is trimmed', async () => {
    const { prisma, service } = setup();

    await service.updateMyCv('user-1', { function: ' Lead ', biography: ' Bio ' });

    expect(prisma.cvs.update).toHaveBeenCalledWith({
      where: { id: 'cv-1' },
      data: { function: 'Lead', biography: 'Bio' },
    });
  });

  it('Given a null biography, When updating the CV, Then the biography is removed', async () => {
    const { prisma, service } = setup();
    const changes = { biography: null } as unknown as UpdateCvDto;

    await service.updateMyCv('user-1', changes);

    expect(prisma.cvs.update).toHaveBeenCalledWith({
      where: { id: 'cv-1' },
      data: { function: undefined, biography: null },
    });
  });

  it('Given no CV, When deleting it, Then a not-found error is raised', async () => {
    const { prisma, service } = setup();
    prisma.cvs.findUnique.mockResolvedValue(null);

    const attempt = service.deleteMyCv('user-1');

    await expect(attempt).rejects.toBeInstanceOf(NotFoundException);
  });

  it('Given a CV, When deleting it, Then it is removed', async () => {
    const { prisma, service } = setup();

    await service.deleteMyCv('user-1');

    expect(prisma.cvs.delete).toHaveBeenCalledWith({ where: { id: 'cv-1' } });
  });
});
