import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { AddCvSkillDto } from './add-cv-skill.dto.js';
import { CreateCvDto } from './create-cv.dto.js';
import { CreateExperienceDto } from './create-experience.dto.js';
import { UpdateCvDto } from './update-cv.dto.js';
import { UpdateExperienceDto } from './update-experience.dto.js';

type FormClass = new () => object;

// Renvoie le nom des champs refusés par la validation.
async function rejectedFields(formClass: FormClass, form: Record<string, unknown>) {
  const errors = await validate(plainToInstance(formClass, form));
  return errors.map((error) => error.property);
}

const SKILL_ID = '3f2b8c1e-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

describe('US-08 CreateCvDto validation', () => {
  it('Given a function and a biography, When validating the form, Then there is no error', async () => {
    const form = { function: 'Developer', biography: 'Short text' };

    const errors = await rejectedFields(CreateCvDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an empty function, When validating the form, Then the function is rejected', async () => {
    const form = { function: '' };

    const errors = await rejectedFields(CreateCvDto, form);

    expect(errors).toEqual(['function']);
  });

  it('Given a biography above 2000 characters, When validating the form, Then the biography is rejected', async () => {
    const form = { function: 'Developer', biography: 'a'.repeat(2001) };

    const errors = await rejectedFields(CreateCvDto, form);

    expect(errors).toEqual(['biography']);
  });
});

describe('US-08 UpdateCvDto validation', () => {
  it('Given an empty form, When validating it, Then there is no error', async () => {
    const form = {};

    const errors = await rejectedFields(UpdateCvDto, form);

    expect(errors).toEqual([]);
  });
});

describe('US-08 CreateExperienceDto validation', () => {
  it('Given a complete experience, When validating the form, Then there is no error', async () => {
    const form = { name: 'Acme', start_date: '2024-01-01', end_date: '2024-06-30', activity: 'Dev' };

    const errors = await rejectedFields(CreateExperienceDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an invalid start date, When validating the form, Then the start date is rejected', async () => {
    const form = { name: 'Acme', start_date: 'yesterday' };

    const errors = await rejectedFields(CreateExperienceDto, form);

    expect(errors).toEqual(['start_date']);
  });

  it('Given an empty name, When validating the form, Then the name is rejected', async () => {
    const form = { name: '', start_date: '2024-01-01' };

    const errors = await rejectedFields(CreateExperienceDto, form);

    expect(errors).toEqual(['name']);
  });
});

describe('US-08 UpdateExperienceDto validation', () => {
  it('Given only an activity, When validating the form, Then there is no error', async () => {
    const form = { activity: 'New text' };

    const errors = await rejectedFields(UpdateExperienceDto, form);

    expect(errors).toEqual([]);
  });
});

describe('US-08 AddCvSkillDto validation', () => {
  it('Given a valid skill id and a function, When validating the form, Then there is no error', async () => {
    const form = { skill_id: SKILL_ID, function: 'Lead' };

    const errors = await rejectedFields(AddCvSkillDto, form);

    expect(errors).toEqual([]);
  });

  it('Given a skill id that is not a UUID, When validating the form, Then the skill id is rejected', async () => {
    const form = { skill_id: '123' };

    const errors = await rejectedFields(AddCvSkillDto, form);

    expect(errors).toEqual(['skill_id']);
  });
});
