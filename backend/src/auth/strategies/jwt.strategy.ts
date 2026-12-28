import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { USERS_SERVICE, type UsersServiceContract } from '../../users/interfaces/users.service.interface.js';

interface JwtPayload {
  sub: string;
  email: string;
  name: string;
  tokenVersion: number;
  tokenUse: 'access' | 'refresh';
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(USERS_SERVICE)
    private readonly usersService: UsersServiceContract,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    if (payload.tokenUse !== 'access') {
      throw new UnauthorizedException('Invalid access token');
    }

    const user = await this.usersService.findAuthUserById(payload.sub);
    if (!user || user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Session expired. Please log in again.');
    }

    return { userId: user.id, name: user.name, email: user.email };
  }
}
