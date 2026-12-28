import { Test, TestingModule } from '@nestjs/testing';
import { UrlsController } from './urls.controller.js';
import { URLS_SERVICE } from './interfaces/urls.service.interface.js';

describe('UrlsController', () => {
  let controller: UrlsController;

  const mockUrlsService = {
    createUrl: vi.fn(),
    deleteUrl: vi.fn(),
    getUserUrls: vi.fn(),
    getOriginalUrl: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UrlsController],
      providers: [{ provide: URLS_SERVICE, useValue: mockUrlsService }],
    }).compile();
    controller = module.get<UrlsController>(UrlsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
