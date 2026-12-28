import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { ShortUrl, UrlDocument } from '../schemas/url.schema.js';
import {
  DuplicateOriginalUrlError,
  DuplicateShortCodeError,
  type NewShortUrlRecord,
  type ShortUrlRecord,
  type UrlRepository,
  type UserUrlPage,
  type UserUrlPageQuery,
} from '../interfaces/url.repository.js';




@Injectable()
export class MongooseUrlRepository implements UrlRepository {
  constructor(
    @InjectModel(ShortUrl.name)
    private readonly urlModel: Model<ShortUrl>,
  ) {}

  async findByOriginalUrl(
    originalUrl: string,
    userId: string,
  ): Promise<ShortUrlRecord | null> {
    const url = await this.urlModel
      .findOne({ originalUrl, userId: new Types.ObjectId(userId) })
      .exec();

    return url ? this.toRecord(url) : null;
  }

  async create(input: NewShortUrlRecord): Promise<ShortUrlRecord> {
    try {
      const url = await new this.urlModel({
        originalUrl: input.originalUrl,
        shortCode: input.shortCode,
        userId: new Types.ObjectId(input.userId),
        clickCount: 0,
      }).save();

      return this.toRecord(url);
    } catch (error: unknown) {
      this.throwDomainDuplicateError(error);
      throw error;
    }
  }

  async deleteByIdForUser(urlId: string, userId: string): Promise<boolean> {
    if (!Types.ObjectId.isValid(urlId)) {
      return false;
    }

    const deletedUrl = await this.urlModel
      .findOneAndDelete({
        _id: new Types.ObjectId(urlId),
        userId: new Types.ObjectId(userId),
      })
      .exec();

    return deletedUrl !== null;
  }

  async findPageForUser(query: UserUrlPageQuery): Promise<UserUrlPage> {
    const filter: FilterQuery<ShortUrl> = {
      userId: new Types.ObjectId(query.userId),
    };

    if (query.search) {
      const escapedSearch = query.search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&',
      );
      const searchExpression = new RegExp(escapedSearch, 'i');

      filter.$or = [
        { originalUrl: searchExpression },
        { shortCode: searchExpression },
      ];
    }

    const [urls, total] = await Promise.all([
      this.urlModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(query.skip)
        .limit(query.limit)
        .exec(),
      this.urlModel.countDocuments(filter).exec(),
    ]);

    return {
      items: urls.map((url) => this.toRecord(url)),
      total,
    };
  }

  async incrementClicksAndGetOriginalUrl(
    shortCode: string,
  ): Promise<string | null> {
    const url = await this.urlModel
      .findOneAndUpdate(
        { shortCode },
        { $inc: { clickCount: 1 } },
        { returnDocument: 'after' },
      )
      .exec();

    return url?.originalUrl ?? null;
  }

  private toRecord(url: UrlDocument): ShortUrlRecord {
    return {
      id: url._id.toString(),
      originalUrl: url.originalUrl,
      shortCode: url.shortCode,
      userId: url.userId.toString(),
      clickCount: url.clickCount,
      createdAt: url.createdAt,
    };
  }

  private throwDomainDuplicateError(error: unknown): void {
    if (
      typeof error !== 'object' ||
      error === null ||
      !('code' in error) ||
      error.code !== 11000
    ) {
      return;
    }

    const duplicate = error as {
      keyPattern?: Record<string, unknown>;
      keyValue?: Record<string, unknown>;
      message?: string;
    };
    const duplicateFields = {
      ...duplicate.keyPattern,
      ...duplicate.keyValue,
    };

    if ('shortCode' in duplicateFields) {
      throw new DuplicateShortCodeError();
    }

    if ('originalUrl' in duplicateFields && 'userId' in duplicateFields) {
      throw new DuplicateOriginalUrlError();
    }

    // An unknown unique-index violation is not safe to retry as a short-code collision.
    throw error;
  }
}
