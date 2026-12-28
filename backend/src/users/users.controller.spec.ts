import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller.js';
import { USERS_SERVICE } from './interfaces/users.service.interface.js';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    emailExists: vi.fn(),
    findByEmail: vi.fn(),
    findAuthUserById: vi.fn(),
    createUser: vi.fn(),
    rotateTokenVersion: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: USERS_SERVICE, useValue: mockUsersService }],
    }).compile();
    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
