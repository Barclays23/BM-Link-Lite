export const URL_REPOSITORY = Symbol('URL_REPOSITORY');
export const SHORT_URL_BASE = Symbol('SHORT_URL_BASE');

export interface NewShortUrlRecord {
  originalUrl: string;
  shortCode: string;
  userId: string;
}

export interface ShortUrlRecord {
  id: string;
  originalUrl: string;
  shortCode: string;
  userId: string;
  clickCount: number;
  createdAt: Date;
}

export interface UserUrlPageQuery {
  userId: string;
  search: string;
  skip: number;
  limit: number;
}

export interface UserUrlPage {
  items: ShortUrlRecord[];
  total: number;
}

/**
 * Persistence contract for short URLs. No Mongoose types escape this boundary.
 */
export interface UrlRepository {
  findByOriginalUrl(originalUrl: string, userId: string): Promise<ShortUrlRecord | null>;
  create(input: NewShortUrlRecord): Promise<ShortUrlRecord>;
  deleteByIdForUser(urlId: string, userId: string): Promise<boolean>;
  findPageForUser(query: UserUrlPageQuery): Promise<UserUrlPage>;
  incrementClicksAndGetOriginalUrl(shortCode: string): Promise<string | null>;
}

export class DuplicateShortCodeError extends Error {
  constructor() {
    super('Generated short code already exists');
    this.name = 'DuplicateShortCodeError';
  }
}

export class DuplicateOriginalUrlError extends Error {
  constructor() {
    super('This user has already shortened the URL');
    this.name = 'DuplicateOriginalUrlError';
  }
}
