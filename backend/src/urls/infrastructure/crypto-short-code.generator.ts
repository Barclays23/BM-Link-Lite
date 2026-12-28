import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { ShortCodeGenerator } from '../interfaces/short-code-generator.interface.js';

@Injectable()
export class CryptoShortCodeGenerator implements ShortCodeGenerator {
  generate(): string {
    return randomBytes(6).toString('base64url');
  }
}
