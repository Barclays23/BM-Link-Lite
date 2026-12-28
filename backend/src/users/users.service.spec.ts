import { ConflictException } from '@nestjs/common';
import { UsersService } from './users.service.js';
import {
  DuplicateUserEmailError,
  type UserRepository,
} from './interfaces/user.repository.js';
import type { PasswordHasher } from './security/password-hasher.interface.js';

describe('UsersService', () => {
  let service: UsersService;
  let repository: {
    emailExists: ReturnType<typeof vi.fn>;
    findByEmail: ReturnType<typeof vi.fn>;
    findAuthUserById: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    rotateTokenVersion: ReturnType<typeof vi.fn>;
  };
  let passwordHasher: {
    hash: ReturnType<typeof vi.fn>;
    compare: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    repository = {
      emailExists: vi.fn().mockResolvedValue(false),
      findByEmail: vi.fn(),
      findAuthUserById: vi.fn(),
      create: vi.fn().mockResolvedValue({
        id: 'user-1',
        name: 'Sajeer',
        email: 'user@example.com',
      }),
      rotateTokenVersion: vi.fn(),
    };
    passwordHasher = {
      hash: vi.fn().mockResolvedValue('secure-password-hash'),
      compare: vi.fn(),
    };

    service = new UsersService(
      repository as unknown as UserRepository,
      passwordHasher as unknown as PasswordHasher,
    );
  });

  it('normalizes the email and hashes the password before saving a user', async () => {
    const result = await service.createUser({
      name: ' Sajeer ',
      email: ' USER@Example.com ',
      password: 'plain-password',
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith('plain-password');
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Sajeer',
      email: 'user@example.com',
      passwordHash: 'secure-password-hash',
    });
    expect(result.email).toBe('user@example.com');
  });

  it('rejects an email that already exists without hashing the password', async () => {
    repository.emailExists.mockResolvedValue(true);

    await expect(
      service.createUser({
        name: 'Sajeer',
        email: 'USER@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('handles a duplicate email detected by the database during a race', async () => {
    repository.create.mockRejectedValue(new DuplicateUserEmailError());

    await expect(
      service.createUser({
        name: 'Sajeer',
        email: 'user@example.com',
        password: 'plain-password',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('normalizes email lookups', async () => {
    await service.emailExists(' USER@Example.com ');

    expect(repository.emailExists).toHaveBeenCalledWith('user@example.com');
  });
});
