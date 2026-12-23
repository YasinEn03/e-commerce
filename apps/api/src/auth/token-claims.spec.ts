import { UnauthorizedException } from '@nestjs/common';
import { toAuthUser } from './token-claims';

describe('toAuthUser', () => {
  it('reads a Keycloak token', () => {
    const claims = { sub: 'anna', aud: ['shop', 'account'], realm_access: { roles: ['admin'] } };

    expect(toAuthUser(claims, 'shop')).toEqual({ id: 'anna', roles: ['admin'] });
  });

  it('reads a Cognito access token', () => {
    const claims = {
      sub: 'anna',
      token_use: 'access',
      client_id: 'shop',
      'cognito:groups': ['admin'],
    };

    expect(toAuthUser(claims, 'shop')).toEqual({ id: 'anna', roles: ['admin'] });
  });

  it('gives no roles if the token has none', () => {
    expect(toAuthUser({ sub: 'anna', aud: 'shop' }, 'shop').roles).toEqual([]);
  });

  it.each([
    ['another API', { sub: 'anna', aud: 'other' }],
    ['no API', { sub: 'anna' }],
    ['another Cognito client', { sub: 'anna', token_use: 'access', client_id: 'other' }],
    // An ID token says who somebody is. It is not a permission to call an API.
    ['the login itself (Cognito ID token)', { sub: 'anna', token_use: 'id', aud: 'shop' }],
    ['nobody', { aud: 'shop' }],
  ])('rejects a token for %s', (_, claims) => {
    expect(() => toAuthUser(claims, 'shop')).toThrow(UnauthorizedException);
  });
});
