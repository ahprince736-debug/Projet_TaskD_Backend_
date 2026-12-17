import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CreateOfferDto } from './create-offer.dto.js';
import { CreateTaskDto } from './create-task.dto.js';
import { UpdateOfferDto } from './update-offer.dto.js';
import { UpdateTaskDto } from './update-task.dto.js';

type FormClass = new () => object;

// Renvoie le nom des champs refusés par la validation.
async function rejectedFields(formClass: FormClass, form: Record<string, unknown>) {
  const errors = await validate(plainToInstance(formClass, form));
  return errors.map((error) => error.property);
}

const offerForm = { name: 'Offer', min_budget: '1000', max_budget: '5000' };

const taskForm = {
  name: 'Task',
  description: 'Text',
  deadline: '2026-12-31T00:00:00.000Z',
  required_level: 'junior',
  min_budget: '100',
  max_budget: '500',
};

describe('US-06 CreateOfferDto validation', () => {
  it('Given a valid offer form, When validating it, Then there is no error', async () => {
    const form = { ...offerForm, currency: 'XOF', description: 'Text' };

    const errors = await rejectedFields(CreateOfferDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an empty name, When validating the form, Then the name is rejected', async () => {
    const form = { ...offerForm, name: '' };

    const errors = await rejectedFields(CreateOfferDto, form);

    expect(errors).toEqual(['name']);
  });

  it('Given a budget that is not a whole number, When validating the form, Then the budget is rejected', async () => {
    const form = { ...offerForm, min_budget: '12.5' };

    const errors = await rejectedFields(CreateOfferDto, form);

    expect(errors).toEqual(['min_budget']);
  });

  it('Given a currency longer than three letters, When validating the form, Then the currency is rejected', async () => {
    const form = { ...offerForm, currency: 'EURO' };

    const errors = await rejectedFields(CreateOfferDto, form);

    expect(errors).toEqual(['currency']);
  });
});

describe('US-06 UpdateOfferDto validation', () => {
  it('Given an empty form, When validating it, Then there is no error', async () => {
    const form = {};

    const errors = await rejectedFields(UpdateOfferDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an empty name, When validating the form, Then the name is rejected', async () => {
    const form = { name: '' };

    const errors = await rejectedFields(UpdateOfferDto, form);

    expect(errors).toEqual(['name']);
  });

  it('Given a negative maximum budget, When validating the form, Then the budget is rejected', async () => {
    const form = { max_budget: '-5' };

    const errors = await rejectedFields(UpdateOfferDto, form);

    expect(errors).toEqual(['max_budget']);
  });
});

describe('US-07 CreateTaskDto validation', () => {
  it('Given a valid task form, When validating it, Then there is no error', async () => {
    const form = { ...taskForm, places_count: 2 };

    const errors = await rejectedFields(CreateTaskDto, form);

    expect(errors).toEqual([]);
  });

  it('Given a deadline that is not a date, When validating the form, Then the deadline is rejected', async () => {
    const form = { ...taskForm, deadline: 'tomorrow' };

    const errors = await rejectedFields(CreateTaskDto, form);

    expect(errors).toEqual(['deadline']);
  });

  it('Given a places count of zero, When validating the form, Then the places count is rejected', async () => {
    const form = { ...taskForm, places_count: 0 };

    const errors = await rejectedFields(CreateTaskDto, form);

    expect(errors).toEqual(['places_count']);
  });

  it('Given a missing required level, When validating the form, Then the level is rejected', async () => {
    const form = { ...taskForm, required_level: '' };

    const errors = await rejectedFields(CreateTaskDto, form);

    expect(errors).toEqual(['required_level']);
  });
});

describe('US-07 UpdateTaskDto validation', () => {
  it('Given only a name, When validating the form, Then there is no error', async () => {
    const form = { name: 'New name' };

    const errors = await rejectedFields(UpdateTaskDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an invalid deadline, When validating the form, Then the deadline is rejected', async () => {
    const form = { deadline: 'soon' };

    const errors = await rejectedFields(UpdateTaskDto, form);

    expect(errors).toEqual(['deadline']);
  });
});
