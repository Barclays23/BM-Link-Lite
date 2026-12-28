import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema.js';
import {
  DuplicateUserEmailError,
  type NewUserRecord,
  type UserCredential,
  type UserIdentity,
  type UserRepository,
} from '../interfaces/user.repository.js';

@Injectable()
export class MongooseUserRepository implements UserRepository {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async emailExists(email: string): Promise<boolean> {
    const matchingUser = await this.userModel.exists({ email }).exec();
    return matchingUser !== null;
  }

  async findByEmail(email: string): Promise<UserCredential | null> {
    const user = await this.userModel
      .findOne({ email })
      .select('+password')
      .exec();

    return user ? this.toCredential(user) : null;
  }

  async findAuthUserById(
    userId: string,
  ): Promise<(UserIdentity & { tokenVersion: number }) | null> {
    const user = await this.userModel
      .findById(userId)
      .select('name email tokenVersion')
      .exec();

    if (!user) {
      return null;
    }

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      tokenVersion: user.tokenVersion,
    };
  }

  async create(input: NewUserRecord): Promise<UserIdentity> {
    try {
      const user = await new this.userModel({
        name: input.name,
        email: input.email,
        password: input.passwordHash,
      }).save();

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      };
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new DuplicateUserEmailError();
      }

      throw error;
    }
  }

  async rotateTokenVersion(
    userId: string,
    expectedVersion: number,
  ): Promise<number | null> {
    const user = await this.userModel
      .findOneAndUpdate(
        { _id: userId, tokenVersion: expectedVersion },
        { $inc: { tokenVersion: 1 } },
        { returnDocument: 'after' },
      )
      .exec();

    return user ? user.tokenVersion : null;
  }

  private toCredential(user: UserDocument): UserCredential {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      password: user.password,
      tokenVersion: user.tokenVersion,
    };
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}
