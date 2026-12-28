import type { LoginDto } from '../dto/login.dto.js';
import type { RegisterDto } from '../dto/register.dto.js';
import type { TokenIdentity, IssuedTokenPair } from './token.service.interface.js';

export const AUTH_SERVICE = Symbol('AUTH_SERVICE');

export interface AuthenticatedUser {
  userId: string;
  name: string;
  email: string;
}

export interface AuthServiceResult {
  message: string;
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
}

export interface AuthServiceContract {
  register(input: RegisterDto): Promise<{
    message: string;
    user: AuthenticatedUser;
  }>;
  login(input: LoginDto): Promise<AuthServiceResult>;
  refreshTheToken(refreshToken: string): Promise<AuthServiceResult>;
  logout(refreshToken?: string): Promise<void>;
}
