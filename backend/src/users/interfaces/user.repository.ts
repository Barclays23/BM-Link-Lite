export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserIdentity {
  id: string;
  name: string;
  email: string;
}

export interface UserCredential extends UserIdentity {
  password: string;
  tokenVersion: number;
}

export interface NewUserRecord {
  name: string;
  email: string;
  passwordHash: string;
}

/**
 * Persistence contract used by the users application service.
 * It deliberately exposes plain application data instead of Mongoose documents.
 */
export interface UserRepository {
  emailExists(email: string): Promise<boolean>;
  findByEmail(email: string): Promise<UserCredential | null>;
  findAuthUserById(userId: string): Promise<(UserIdentity & { tokenVersion: number }) | null>;
  create(input: NewUserRecord): Promise<UserIdentity>;
  rotateTokenVersion(userId: string, expectedVersion: number): Promise<number | null>;
}

export class DuplicateUserEmailError extends Error {
  constructor() {
    super('A user with this email already exists');
    this.name = 'DuplicateUserEmailError';
  }
}
