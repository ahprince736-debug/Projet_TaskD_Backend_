import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { RegisterDto } from './register.dto.js';

const validForm = {
  last_name: 'Lovelace',
  first_name: 'Ada',
  profession: 'Engineer',
  phone_number: '+22912345678',
  email: 'ada@example.com',
  password: 'Password1',
  accept_cgu: true,
  account_type: 'collaborator',
};

// Renvoie le nom des champs refusés par la validation.
async function rejectedFields(form: Record<string, unknown>) {
  const errors = await validate(plainToInstance(RegisterDto, form));
  return errors.map((error) => error.property);
}

describe('US-04 RegisterDto validation', () => {
  it('Given a complete valid form, When validating it, Then there is no error', async () => {
    const form = { ...validForm };

    const errors = await rejectedFields(form);

    expect(errors).toEqual([]);
  });

  it('Given an invalid email, When validating the form, Then the email is rejected', async () => {
    const form = { ...validForm, email: 'not-an-email' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['email']);
  });

  it('Given a password without digit, When validating the form, Then the password is rejected', async () => {
    const form = { ...validForm, password: 'OnlyLetters' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['password']);
  });

  it('Given a password shorter than 8 characters, When validating the form, Then the password is rejected', async () => {
    const form = { ...validForm, password: 'Ab1' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['password']);
  });

  it('Given a phone number without international prefix, When validating the form, Then the phone number is rejected', async () => {
    const form = { ...validForm, phone_number: '0612345678' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['phone_number']);
  });

  it('Given the terms of use refused, When validating the form, Then the acceptance is rejected', async () => {
    const form = { ...validForm, accept_cgu: false };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['accept_cgu']);
  });

  it('Given an unknown account type, When validating the form, Then the account type is rejected', async () => {
    const form = { ...validForm, account_type: 'admin' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['account_type']);
  });

  it('Given a missing last name, When validating the form, Then the last name is rejected', async () => {
    const form = { ...validForm, last_name: '' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['last_name']);
  });
});
