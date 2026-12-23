import { UnauthorizedException } from '@nestjs/common';
import { AuthUser } from './auth-user';

export interface TokenClaims {
  sub?: string;
  aud?: string | string[];
  // Keycloak
  realm_access?: { roles?: string[] };
  // AWS Cognito
  token_use?: string;
  client_id?: string;
  'cognito:groups'?: string[];
}

/**
 * Reads the user from a token whose signature, issuer and expiry are already verified.
 *
 * Keycloak names the API in "aud". Cognito access tokens have no "aud" and name the client in
 * "client_id" instead.
 */
export function toAuthUser(claims: TokenClaims, audience: string): AuthUser {
  const audiences = [claims.aud ?? []].flat();
  const isCognitoToken = claims.token_use !== undefined;
  const isForThisApi = isCognitoToken
    ? claims.token_use === 'access' && claims.client_id === audience
    : audiences.includes(audience);

  if (!isForThisApi || !claims.sub) {
    throw new UnauthorizedException('The token was not issued for this API');
  }

  const roles = isCognitoToken ? claims['cognito:groups'] : claims.realm_access?.roles;
  return { id: claims.sub, roles: roles ?? [] };
}
