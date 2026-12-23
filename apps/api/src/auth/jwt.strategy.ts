import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { passportJwtSecret } from 'jwks-rsa';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Environment } from '../config/environment';
import { AuthUser } from './auth-user';
import { TokenClaims, toAuthUser } from './token-claims';

/** Checks signature, issuer and expiry of the access token sent with a request. */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly audience: string;

  constructor(config: ConfigService<Environment, true>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      issuer: config.getOrThrow('OIDC_ISSUER', { infer: true }),
      // Fixed, so a token can't choose a weaker algorithm for itself.
      algorithms: ['RS256'],
      // Loads the public keys of the login provider and keeps them for a while.
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: config.getOrThrow('OIDC_JWKS_URI', { infer: true }),
        cache: true,
        rateLimit: true,
      }),
    });
    this.audience = config.getOrThrow('OIDC_AUDIENCE', { infer: true });
  }

  validate(claims: TokenClaims): AuthUser {
    return toAuthUser(claims, this.audience);
  }
}
