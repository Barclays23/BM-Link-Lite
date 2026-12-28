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

/** Persistence contract for short URLs. */
export interface UrlRepository {
  findByOriginalUrl(originalUrl: string, userId: string): Promise<ShortUrlRecord | null>;
  create(input: NewShortUrlRecord): Promise<ShortUrlRecord>;
  deleteByIdForUser(urlId: string, userId: string): Promise<boolean>;
  findPageForUser(query: UserUrlPageQuery): Promise<UserUrlPage>;
  incrementClicksAndGetOriginalUrl(shortCode: string): Promise<string | null>;
}
