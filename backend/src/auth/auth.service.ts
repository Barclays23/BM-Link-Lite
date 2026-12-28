import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { USERS_SERVICE, type UsersServiceContract } from '../users/interfaces/users.service.interface.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PASSWORD_HASHER, type PasswordHasher } from '../users/security/password-hasher.interface.js';
import { TOKEN_SERVICE, type TokenService } from './interfaces/token.service.interface.js';
import { AUTH_SERVICE, type AuthServiceContract } from './interfaces/auth.service.interface.js';

@Injectable()
export class AuthService implements AuthServiceContract {
  constructor(
    @Inject(USERS_SERVICE)
    private readonly usersService: UsersServiceContract,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenService,
  ) {}

  async register(registerDto: RegisterDto) {
    const user = await this.usersService.createUser({
      name: registerDto.name,
      email: registerDto.email,
      password: registerDto.password,
    });

    return {
      message: 'Registration successful',
      user: { userId: user.id, name: user.name, email: user.email },
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);
    if (!user || !(await this.passwordHasher.compare(loginDto.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.tokenService.issueTokens({
      sub: user.id,
      email: user.email,
      name: user.name,
      tokenVersion: user.tokenVersion ?? 0,
    });

    return {
      message: 'Login successful',
      ...tokens,
      user: { userId: user.id, name: user.name, email: user.email },
    };
  }

  async refreshTheToken(incomingRefreshToken: string) {
    if (!incomingRefreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }

    const payload = await this.tokenService.verifyRefreshToken(incomingRefreshToken);
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const newVersion = await this.usersService.rotateTokenVersion(payload.sub, payload.tokenVersion);
    if (newVersion === null) {
      throw new UnauthorizedException('Refresh token has already been used or revoked');
    }

    const user = await this.usersService.findAuthUserById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const tokens = await this.tokenService.issueTokens({
      sub: user.id,
      email: user.email,
      name: user.name,
      tokenVersion: newVersion,
    });

    return {
      message: 'Token refreshed successfully',
      ...tokens,
      user: { userId: user.id, name: user.name, email: user.email },
    };
  }

  async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) return;
    const payload = await this.tokenService.verifyRefreshToken(refreshToken);
    if (payload) {
      await this.usersService.rotateTokenVersion(payload.sub, payload.tokenVersion);
    }
  }
}
