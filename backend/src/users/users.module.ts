import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { User, UserSchema } from './schemas/user.schema.js';
import { USER_REPOSITORY } from './interfaces/user.repository.js';
import { MongooseUserRepository } from './persistence/mongoose-user.repository.js';
import { PASSWORD_HASHER } from './security/password-hasher.interface.js';
import { BcryptPasswordHasher } from './security/bcrypt-password.hasher.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: USER_REPOSITORY,
      useClass: MongooseUserRepository,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasher,
    },
  ],
  exports: [UsersService, PASSWORD_HASHER],
})
export class UsersModule {}
