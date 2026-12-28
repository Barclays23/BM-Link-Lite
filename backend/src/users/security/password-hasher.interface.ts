export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');

/**
 * Password hashing contract. Application services do not depend on bcrypt.
 */
export interface PasswordHasher {
  hash(plainTextPassword: string): Promise<string>;
  compare(plainTextPassword: string, passwordHash: string): Promise<boolean>;
}
