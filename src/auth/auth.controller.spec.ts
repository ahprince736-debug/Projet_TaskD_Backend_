import { vi } from 'vitest';

import { AuthController } from './auth.controller.js';
import type { AuthService } from './auth.service.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

// Faux service : on vérifie seulement que le contrôleur lui passe la requête.
function setup() {
  const authService = {
    register: vi.fn().mockResolvedValue({ message: 'registered' }),
    login: vi.fn().mockResolvedValue({ message: 'logged-in' }),
  };
  const controller = new AuthController(authService as unknown as AuthService);
  return { authService, controller };
}

describe('US-03 AuthController register', () => {
  it('Given a registration form, When posting it, Then the service receives the same data', async () => {
    const { authService, controller } = setup();
    const dto = { email: 'ada@example.com' } as RegisterDto;

    await controller.register(dto);

    expect(authService.register).toHaveBeenCalledWith(dto);
  });

  it('Given a registration form, When posting it, Then the service result is returned', async () => {
    const { controller } = setup();
    const dto = { email: 'ada@example.com' } as RegisterDto;

    const result = await controller.register(dto);

    expect(result).toEqual({ message: 'registered' });
  });
});

describe('US-05 AuthController login', () => {
  it('Given login credentials, When posting them, Then the service receives the same data', async () => {
    const { authService, controller } = setup();
    const dto = { identifier: 'ada', password: 'Password1' } as LoginDto;

    await controller.login(dto);

    expect(authService.login).toHaveBeenCalledWith(dto);
  });

  it('Given login credentials, When posting them, Then the service result is returned', async () => {
    const { controller } = setup();
    const dto = { identifier: 'ada', password: 'Password1' } as LoginDto;

    const result = await controller.login(dto);

    expect(result).toEqual({ message: 'logged-in' });
  });
});
