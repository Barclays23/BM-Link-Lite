import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { ShortUrl, ShortUrlSchema } from './schemas/url.schema.js';
import { RedirectController } from './redirect.controller.js';
import { UrlsController } from './urls.controller.js';
import { UrlsService } from './urls.service.js';
import { URL_REPOSITORY, SHORT_URL_BASE } from './interfaces/url.repository.js';
import { MongooseUrlRepository } from './persistence/mongoose-url.repository.js';
import { SHORT_CODE_GENERATOR } from './interfaces/short-code-generator.interface.js';
import { CryptoShortCodeGenerator } from './infrastructure/crypto-short-code.generator.js';
import { URLS_SERVICE } from './interfaces/urls.service.interface.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ShortUrl.name, schema: ShortUrlSchema }]),
    AuthModule,
  ],
  controllers: [UrlsController, RedirectController],
  providers: [
    { provide: URLS_SERVICE, useClass: UrlsService },
    {
      provide: SHORT_URL_BASE,
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => configService.getOrThrow<string>('SHORT_URL_BASE'),
    },
    { provide: URL_REPOSITORY, useClass: MongooseUrlRepository },
    { provide: SHORT_CODE_GENERATOR, useClass: CryptoShortCodeGenerator },
  ],
})
export class UrlsModule {}
