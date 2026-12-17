import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { AcceptApplicationDto } from './accept-application.dto.js';
import { CreateApplicationDto } from './create-application.dto.js';
import { RejectApplicationDto } from './reject-application.dto.js';

type FormClass = new () => object;

// Renvoie le nom des champs refusés par la validation.
async function rejectedFields(formClass: FormClass, form: Record<string, unknown>) {
  const errors = await validate(plainToInstance(formClass, form));
  return errors.map((error) => error.property);
}

describe('US-09 CreateApplicationDto validation', () => {
  it('Given no message, When validating the form, Then there is no error', async () => {
    const form = {};

    const errors = await rejectedFields(CreateApplicationDto, form);

    expect(errors).toEqual([]);
  });

  it('Given a message above 1000 characters, When validating the form, Then the message is rejected', async () => {
    const form = { motivation_message: 'a'.repeat(1001) };

    const errors = await rejectedFields(CreateApplicationDto, form);

    expect(errors).toEqual(['motivation_message']);
  });
});

describe('US-09 AcceptApplicationDto validation', () => {
  it('Given a numeric amount, When validating the form, Then there is no error', async () => {
    const form = { agreed_amount: '2500' };

    const errors = await rejectedFields(AcceptApplicationDto, form);

    expect(errors).toEqual([]);
  });

  it('Given an amount that is not a number, When validating the form, Then the amount is rejected', async () => {
    const form = { agreed_amount: 'lots' };

    const errors = await rejectedFields(AcceptApplicationDto, form);

    expect(errors).toEqual(['agreed_amount']);
  });
});

describe('US-09 RejectApplicationDto validation', () => {
  it('Given a reason, When validating the form, Then there is no error', async () => {
    const form = { rejection_reason: 'Profile does not match' };

    const errors = await rejectedFields(RejectApplicationDto, form);

    expect(errors).toEqual([]);
  });

  it('Given a reason above 1000 characters, When validating the form, Then the reason is rejected', async () => {
    const form = { rejection_reason: 'a'.repeat(1001) };

    const errors = await rejectedFields(RejectApplicationDto, form);

    expect(errors).toEqual(['rejection_reason']);
  });
});
