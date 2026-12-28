import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CreateUrlDto } from './dto/create-url.dto.js';
import { GetUrlsQueryDto } from './dto/get-urls.dto.js';
import { DuplicateOriginalUrlError } from './errors/duplicate-original-url.error.js';
import { DuplicateShortCodeError } from './errors/duplicate-short-code.error.js';
import {
  URL_REPOSITORY,
  SHORT_URL_BASE,
  type UrlRepository,
} from './interfaces/url.repository.js';
import {
  SHORT_CODE_GENERATOR,
  type ShortCodeGenerator,
} from './interfaces/short-code-generator.interface.js';
import { URLS_SERVICE, type UrlsServiceContract } from './interfaces/urls.service.interface.js';





@Injectable()
export class UrlsService implements UrlsServiceContract {
  constructor(
    @Inject(URL_REPOSITORY) private readonly urlRepository: UrlRepository,
    @Inject(SHORT_CODE_GENERATOR) private readonly shortCodeGenerator: ShortCodeGenerator,
    @Inject(SHORT_URL_BASE) private readonly shortUrlBase: string,
  ) {}

  async createUrl(createUrlDto: CreateUrlDto, userId: string) {
    const existingUrl = await this.urlRepository.findByOriginalUrl(createUrlDto.originalUrl, userId);
    if (existingUrl) throw new ConflictException('You have already shortened this URL.');

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const savedUrl = await this.urlRepository.create({
          originalUrl: createUrlDto.originalUrl,
          shortCode: this.shortCodeGenerator.generate(),
          userId,
        });
        return this.toResponse(savedUrl);
      } catch (error: unknown) {
        if (error instanceof DuplicateOriginalUrlError) {
          throw new ConflictException('You have already shortened this URL.');
        }
        if (error instanceof DuplicateShortCodeError) continue;
        throw error;
      }
    }

    throw new ServiceUnavailableException('Could not generate a unique short code. Please try again.');
  }

  async deleteUrl(urlId: string, userId: string) {
    const wasDeleted = await this.urlRepository.deleteByIdForUser(urlId, userId);
    if (!wasDeleted) throw new NotFoundException('Short URL not found');
    return { message: 'Short URL deleted successfully' };
  }

  async getUserUrls(userId: string, query: GetUrlsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 5;
    const search = query.search?.trim() ?? '';
    const result = await this.urlRepository.findPageForUser({
      userId,
      search,
      skip: (page - 1) * limit,
      limit,
    });

    return {
      data: result.items.map((url) => this.toResponse(url)),
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }

  async getOriginalUrl(shortCode: string): Promise<string> {
    const originalUrl = await this.urlRepository.incrementClicksAndGetOriginalUrl(shortCode);
    if (!originalUrl) throw new NotFoundException('Short URL not found');
    return originalUrl;
  }

  private toResponse(url: {
    id: string;
    originalUrl: string;
    shortCode: string;
    clickCount: number;
    createdAt: Date;
  }) {
    const baseUrl = this.shortUrlBase.replace(/\/+$/, '');
    return {
      id: url.id,
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      shortUrl: `${baseUrl}/${url.shortCode}`,
      clickCount: url.clickCount,
      createdAt: url.createdAt,
    };
  }
}
