import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { USERS_SERVICE, type UsersServiceContract } from './interfaces/users.service.interface.js';

@Controller('users')
export class UsersController {
  constructor(
    @Inject(USERS_SERVICE)
    private readonly usersService: UsersServiceContract,
  ) {}

  @Post()
  createUser(@Body() createUserDto: CreateUserDto) {
    return this.usersService.createUser(createUserDto);
  }

  @Get('check-email')
  async checkEmail(@Query('email') email: string) {
    const exists = await this.usersService.emailExists(email);
    return { email, exists };
  }
}
