import type { CreateUrlDto } from '../dto/create-url.dto.js';
import type { GetUrlsQueryDto } from '../dto/get-urls.dto.js';

export const URLS_SERVICE = Symbol('URLS_SERVICE');

export interface ShortUrlResponse {
  id: string;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  clickCount: number;
  createdAt: Date;
}

export interface UserUrlsResponse {
  data: ShortUrlResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UrlsServiceContract {
  createUrl(input: CreateUrlDto, userId: string): Promise<ShortUrlResponse>;
  deleteUrl(urlId: string, userId: string): Promise<{ message: string }>;
  getUserUrls(userId: string, query: GetUrlsQueryDto): Promise<UserUrlsResponse>;
  getOriginalUrl(shortCode: string): Promise<string>;
}
