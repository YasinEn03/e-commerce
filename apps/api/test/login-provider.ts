import { generateKeyPairSync, KeyObject } from 'node:crypto';
import { createServer, Server } from 'node:http';
import { AddressInfo } from 'node:net';
import { sign, SignOptions } from 'jsonwebtoken';

const KEY_ID = 'test-key';
const ISSUER = 'https://login.test/realms/shop';
const AUDIENCE = 'shop-api';

/** Stands in for Keycloak: publishes a public key and issues tokens signed with it. */
export class LoginProvider {
  private readonly keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
  private server?: Server;

  /** Must run before the API starts, because it sets the address of the keys. */
  async start(): Promise<void> {
    const jwk = { ...this.keys.publicKey.export({ format: 'jwk' }), kid: KEY_ID, use: 'sig' };
    const server = createServer((_, response) => {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ keys: [{ ...jwk, alg: 'RS256' }] }));
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    this.server = server;

    const { port } = server.address() as AddressInfo;
    process.env.OIDC_ISSUER = ISSUER;
    process.env.OIDC_AUDIENCE = AUDIENCE;
    process.env.OIDC_JWKS_URI = `http://127.0.0.1:${port}/certs`;
  }

  stop(): void {
    this.server?.close();
  }

  token(
    { sub = 'user-1', roles = [] as string[] } = {},
    options: SignOptions = {},
    key: KeyObject = this.keys.privateKey,
  ): string {
    return sign({ sub, realm_access: { roles } }, key, {
      algorithm: 'RS256',
      keyid: KEY_ID,
      issuer: ISSUER,
      audience: AUDIENCE,
      expiresIn: '5m',
      ...options,
    });
  }
}
