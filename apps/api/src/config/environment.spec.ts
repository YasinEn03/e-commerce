import { validateEnvironment } from './environment';

const valid = {
  DB_HOST: 'localhost',
  DB_USERNAME: 'shop',
  DB_PASSWORD: 'secret-value',
  DB_NAME: 'shop',
  OIDC_ISSUER: 'http://localhost:8080/realms/shop',
  OIDC_JWKS_URI: 'http://keycloak:8080/realms/shop/protocol/openid-connect/certs',
  OIDC_AUDIENCE: 'shop',
};

describe('validateEnvironment', () => {
  it('fills in defaults and converts numbers', () => {
    const environment = validateEnvironment({ ...valid, PORT: '8080' });

    expect(environment).toMatchObject({ PORT: 8080, DB_PORT: 5432, DB_SSL: 'false' });
  });

  it('names a missing variable', () => {
    expect(() => validateEnvironment({ ...valid, DB_HOST: undefined })).toThrow('DB_HOST');
  });

  it('rejects an invalid port without printing other values', () => {
    const validate = () => validateEnvironment({ ...valid, DB_PORT: 'abc' });

    expect(validate).toThrow('DB_PORT');
    expect(validate).not.toThrow('secret-value');
  });
});
