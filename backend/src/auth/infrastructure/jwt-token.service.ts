import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import type {
  IssuedTokenPair,
  TokenClaims,
  TokenIdentity,
  TokenService,
} from '../interfaces/token.service.interface.js';

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async issueTokens(identity: TokenIdentity): Promise<IssuedTokenPair> {
    const accessOptions: JwtSignOptions = {
      secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      expiresIn: this.configService.getOrThrow<string>(
        'JWT_ACCESS_EXPIRES_IN',
      ) as JwtSignOptions['expiresIn'],
    };

    const refreshOptions: JwtSignOptions = {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.getOrThrow<string>(
        'JWT_REFRESH_EXPIRES_IN',
      ) as JwtSignOptions['expiresIn'],
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...identity, tokenUse: 'access' },
        accessOptions,
      ),
      this.jwtService.signAsync(
        { ...identity, tokenUse: 'refresh' },
        refreshOptions,
      ),
    ]);

    return { accessToken, refreshToken };
  }

  async verifyRefreshToken(token: string): Promise<TokenClaims | null> {
    try {
      const claims = await this.jwtService.verifyAsync<TokenClaims>(token, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });

      return claims.tokenUse === 'refresh' ? claims : null;
    } catch {
      return null;
    }
  }
}
