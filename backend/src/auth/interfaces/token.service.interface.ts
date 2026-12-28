export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface TokenIdentity {
  sub: string;
  email: string;
  name: string;
  tokenVersion: number;
}

export interface TokenClaims extends TokenIdentity {
  tokenUse: 'access' | 'refresh';
}

export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
}

/**
 * Token contract used by authentication use cases.
 * JWT signing and verification details live in the infrastructure adapter.
 */
export interface TokenService {
  issueTokens(identity: TokenIdentity): Promise<IssuedTokenPair>;
  verifyRefreshToken(token: string): Promise<TokenClaims | null>;
}
