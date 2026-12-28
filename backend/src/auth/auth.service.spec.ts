import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import type { PasswordHasher } from '../users/security/password-hasher.interface.js';
import type { TokenService } from './interfaces/token.service.interface.js';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: {
    createUser: ReturnType<typeof vi.fn>;
    findByEmail: ReturnType<typeof vi.fn>;
    findAuthUserById: ReturnType<typeof vi.fn>;
    rotateTokenVersion: ReturnType<typeof vi.fn>;
  };
  let passwordHasher: {
    hash: ReturnType<typeof vi.fn>;
    compare: ReturnType<typeof vi.fn>;
  };
  let tokenService: {
    issueTokens: ReturnType<typeof vi.fn>;
    verifyRefreshToken: ReturnType<typeof vi.fn>;
  };

  const credential = {
    id: 'user-1',
    name: 'Sajeer',
    email: 'user@example.com',
    password: 'stored-hash',
    tokenVersion: 2,
  };

  beforeEach(() => {
    usersService = {
      createUser: vi.fn(),
      findByEmail: vi.fn().mockResolvedValue(credential),
      findAuthUserById: vi.fn(),
      rotateTokenVersion: vi.fn(),
    };
    passwordHasher = {
      hash: vi.fn(),
      compare: vi.fn().mockResolvedValue(true),
    };
    tokenService = {
      issueTokens: vi.fn().mockResolvedValue({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      }),
      verifyRefreshToken: vi.fn(),
    };

    service = new AuthService(
      usersService as unknown as UsersService,
      passwordHasher as unknown as PasswordHasher,
      tokenService as unknown as TokenService,
    );
  });

  it('authenticates through the password and token abstractions', async () => {
    const result = await service.login({
      email: 'user@example.com',
      password: 'plain-password',
    });

    expect(passwordHasher.compare).toHaveBeenCalledWith(
      'plain-password',
      'stored-hash',
    );
    expect(tokenService.issueTokens).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 2,
    });
    expect(result.user).toEqual({
      userId: 'user-1',
      name: 'Sajeer',
      email: 'user@example.com',
    });
  });

  it('does not issue tokens when credentials are invalid', async () => {
    passwordHasher.compare.mockResolvedValue(false);

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(tokenService.issueTokens).not.toHaveBeenCalled();
  });

  it('rotates the refresh-token version before issuing a new token pair', async () => {
    tokenService.verifyRefreshToken.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 2,
      tokenUse: 'refresh',
    });
    usersService.rotateTokenVersion.mockResolvedValue(3);
    usersService.findAuthUserById.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 3,
    });

    const result = await service.refreshTheToken('old-refresh-token');

    expect(usersService.rotateTokenVersion).toHaveBeenCalledWith('user-1', 2);
    expect(tokenService.issueTokens).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 3,
    });
    expect(result.user.userId).toBe('user-1');
  });

  it('rejects a reused refresh token', async () => {
    tokenService.verifyRefreshToken.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 2,
      tokenUse: 'refresh',
    });
    usersService.rotateTokenVersion.mockResolvedValue(null);

    await expect(
      service.refreshTheToken('already-used-refresh-token'),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(tokenService.issueTokens).not.toHaveBeenCalled();
  });

  it('revokes the current refresh-token version on logout', async () => {
    tokenService.verifyRefreshToken.mockResolvedValue({
      sub: 'user-1',
      email: 'user@example.com',
      name: 'Sajeer',
      tokenVersion: 2,
      tokenUse: 'refresh',
    });

    await service.logout('refresh-token');

    expect(usersService.rotateTokenVersion).toHaveBeenCalledWith('user-1', 2);
  });
});
