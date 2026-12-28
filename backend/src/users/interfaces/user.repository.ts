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

/** Persistence contract. Mongoose-specific types must not cross this boundary. */
export interface UserRepository {
  emailExists(email: string): Promise<boolean>;
  findByEmail(email: string): Promise<UserCredential | null>;
  findAuthUserById(userId: string): Promise<(UserIdentity & { tokenVersion: number }) | null>;
  create(input: NewUserRecord): Promise<UserIdentity>;
  rotateTokenVersion(userId: string, expectedVersion: number): Promise<number | null>;
}
