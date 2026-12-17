import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { LoginDto } from './login.dto.js';

// Renvoie le nom des champs refusés par la validation.
async function rejectedFields(form: Record<string, unknown>) {
  const errors = await validate(plainToInstance(LoginDto, form));
  return errors.map((error) => error.property);
}

describe('US-05 LoginDto validation', () => {
  it('Given an identifier and a password, When validating the form, Then there is no error', async () => {
    const form = { identifier: 'ada', password: 'Password1' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual([]);
  });

  it('Given an empty identifier, When validating the form, Then the identifier is rejected', async () => {
    const form = { identifier: '', password: 'Password1' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['identifier']);
  });

  it('Given a password shorter than 8 characters, When validating the form, Then the password is rejected', async () => {
    const form = { identifier: 'ada', password: 'short' };

    const errors = await rejectedFields(form);

    expect(errors).toEqual(['password']);
  });
});
