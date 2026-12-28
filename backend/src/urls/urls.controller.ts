import { Body, Controller, Delete, Get, Inject, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { CreateUrlDto } from './dto/create-url.dto.js';
import { GetUrlsQueryDto } from './dto/get-urls.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { URLS_SERVICE, type UrlsServiceContract } from './interfaces/urls.service.interface.js';

interface AuthenticatedRequest extends Request {
  user: { userId: string; email: string };
}

@Controller('urls')
@UseGuards(JwtAuthGuard)
export class UrlsController {
  constructor(
    @Inject(URLS_SERVICE)
    private readonly urlsService: UrlsServiceContract,
  ) {}

  @Post()
  createUrl(
    @Body() createUrlDto: CreateUrlDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.urlsService.createUrl(createUrlDto, request.user.userId);
  }

  @Get()
  getUserUrls(
    @Req() request: AuthenticatedRequest,
    @Query() query: GetUrlsQueryDto,
  ) {
    return this.urlsService.getUserUrls(request.user.userId, query);
  }

  @Delete(':id')
  deleteUrl(
    @Param('id') urlId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.urlsService.deleteUrl(urlId, request.user.userId);
  }
}
