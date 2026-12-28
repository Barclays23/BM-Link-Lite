import { ConflictException, Inject, Injectable } from '@nestjs/common';
import {
  USER_REPOSITORY,
  type UserRepository,
} from './interfaces/user.repository.js';
import { DuplicateUserEmailError } from './errors/duplicate-user-email.error.js';
import { PASSWORD_HASHER, type PasswordHasher } from './security/password-hasher.interface.js';
import { USERS_SERVICE, type UsersServiceContract } from './interfaces/users.service.interface.js';
import { CreateUserDto } from './dto/create-user.dto.js';

@Injectable()
export class UsersService implements UsersServiceContract {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
  ) {}

  emailExists(email: string): Promise<boolean> {
    return this.userRepository.emailExists(this.normalizeEmail(email));
  }

  findByEmail(email: string) {
    return this.userRepository.findByEmail(this.normalizeEmail(email));
  }

  findAuthUserById(userId: string) {
    return this.userRepository.findAuthUserById(userId);
  }

  async createUser(createUserDto: CreateUserDto) {
    const email = this.normalizeEmail(createUserDto.email);

    if (await this.userRepository.emailExists(email)) {
      throw new ConflictException('A user with this email already exists');
    }

    const passwordHash = await this.passwordHasher.hash(createUserDto.password);

    try {
      return await this.userRepository.create({
        name: createUserDto.name.trim(),
        email,
        passwordHash,
      });
    } catch (error: unknown) {
      if (error instanceof DuplicateUserEmailError) {
        throw new ConflictException('A user with this email already exists');
      }
      throw error;
    }
  }

  rotateTokenVersion(userId: string, expectedVersion: number): Promise<number | null> {
    return this.userRepository.rotateTokenVersion(userId, expectedVersion);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
