import type { CreateUserDto } from '../dto/create-user.dto.js';
import type { UserCredential, UserIdentity } from './user.repository.js';

export const USERS_SERVICE = Symbol('USERS_SERVICE');

export interface UsersServiceContract {
  emailExists(email: string): Promise<boolean>;
  findByEmail(email: string): Promise<UserCredential | null>;
  findAuthUserById(userId: string): Promise<(UserIdentity & { tokenVersion: number }) | null>;
  createUser(input: CreateUserDto): Promise<UserIdentity>;
  rotateTokenVersion(userId: string, expectedVersion: number): Promise<number | null>;
}
