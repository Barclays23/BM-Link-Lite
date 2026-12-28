import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { UrlsService } from './urls.service.js';
import {
  DuplicateOriginalUrlError,
  DuplicateShortCodeError,
  type UrlRepository,
} from './interfaces/url.repository.js';
import type { ShortCodeGenerator } from './interfaces/short-code-generator.interface.js';

describe('UrlsService', () => {
  let service: UrlsService;
  let repository: {
    findByOriginalUrl: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    deleteByIdForUser: ReturnType<typeof vi.fn>;
    findPageForUser: ReturnType<typeof vi.fn>;
    incrementClicksAndGetOriginalUrl: ReturnType<typeof vi.fn>;
  };
  let shortCodeGenerator: {
    generate: ReturnType<typeof vi.fn>;
  };
  const storedUrl = {
    id: 'url-1',
    originalUrl: 'https://example.com/page',
    shortCode: 'abc123',
    userId: 'user-1',
    clickCount: 4,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  beforeEach(() => {
    repository = {
      findByOriginalUrl: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(storedUrl),
      deleteByIdForUser: vi.fn().mockResolvedValue(true),
      findPageForUser: vi.fn().mockResolvedValue({
        items: [storedUrl],
        total: 1,
      }),
      incrementClicksAndGetOriginalUrl: vi
        .fn()
        .mockResolvedValue(storedUrl.originalUrl),
    };
    shortCodeGenerator = {
      generate: vi.fn().mockReturnValue('abc123'),
    };

    service = new UrlsService(
      repository as unknown as UrlRepository,
      shortCodeGenerator as unknown as ShortCodeGenerator,
      'https://short.example/r/',
    );
  });

  it('creates a short URL using the injected repository and code generator', async () => {
    const result = await service.createUrl(
      { originalUrl: storedUrl.originalUrl },
      'user-1',
    );

    expect(repository.create).toHaveBeenCalledWith({
      originalUrl: storedUrl.originalUrl,
      shortCode: 'abc123',
      userId: 'user-1',
    });
    expect(result).toMatchObject({
      id: 'url-1',
      shortUrl: 'https://short.example/r/abc123',
      clickCount: 4,
    });
  });

  it('rejects a URL the user has already shortened', async () => {
    repository.findByOriginalUrl.mockResolvedValue(storedUrl);

    await expect(
      service.createUrl({ originalUrl: storedUrl.originalUrl }, 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repository.create).not.toHaveBeenCalled();
  });

  it('tries another code after a short-code collision', async () => {
    repository.create
      .mockRejectedValueOnce(new DuplicateShortCodeError())
      .mockResolvedValueOnce(storedUrl);
    shortCodeGenerator.generate
      .mockReturnValueOnce('collision')
      .mockReturnValueOnce('abc123');

    await service.createUrl(
      { originalUrl: storedUrl.originalUrl },
      'user-1',
    );

    expect(repository.create).toHaveBeenCalledTimes(2);
    expect(shortCodeGenerator.generate).toHaveBeenCalledTimes(2);
  });

  it('converts a duplicate URL race into a conflict response', async () => {
    repository.create.mockRejectedValue(new DuplicateOriginalUrlError());

    await expect(
      service.createUrl({ originalUrl: storedUrl.originalUrl }, 'user-1'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns user-scoped URL history with pagination metadata', async () => {
    const result = await service.getUserUrls('user-1', {
      page: 2,
      limit: 5,
      search: 'example',
    });

    expect(repository.findPageForUser).toHaveBeenCalledWith({
      userId: 'user-1',
      search: 'example',
      skip: 5,
      limit: 5,
    });
    expect(result).toMatchObject({
      total: 1,
      page: 2,
      limit: 5,
      totalPages: 1,
      data: [{ id: 'url-1', shortUrl: 'https://short.example/r/abc123' }],
    });
  });

  it('does not delete a URL that does not belong to the user or does not exist', async () => {
    repository.deleteByIdForUser.mockResolvedValue(false);

    await expect(
      service.deleteUrl('url-1', 'another-user'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns the destination after asking the repository to increment clicks', async () => {
    await expect(service.getOriginalUrl('abc123')).resolves.toBe(
      storedUrl.originalUrl,
    );
    expect(repository.incrementClicksAndGetOriginalUrl).toHaveBeenCalledWith(
      'abc123',
    );
  });

  it('returns not found for an unknown short code', async () => {
    repository.incrementClicksAndGetOriginalUrl.mockResolvedValue(null);

    await expect(
      service.getOriginalUrl('missing-code'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
