import { Controller, Get, Inject, Param, Redirect } from '@nestjs/common';
import { URLS_SERVICE, type UrlsServiceContract } from './interfaces/urls.service.interface.js';

@Controller('r')
export class RedirectController {
  constructor(
    @Inject(URLS_SERVICE)
    private readonly urlsService: UrlsServiceContract,
  ) {}

  @Get(':code')
  @Redirect()
  async redirect(@Param('code') code: string) {
    const originalUrl = await this.urlsService.getOriginalUrl(code);
    return { url: originalUrl, statusCode: 302 };
  }
}
