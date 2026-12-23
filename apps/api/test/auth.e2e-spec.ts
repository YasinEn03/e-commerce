import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './create-test-app';
import { LoginProvider } from './login-provider';

const mug = { title: 'Mug', price: 12.5, stock: 3 };
const admin = { roles: ['admin'] };

describe('Login (e2e)', () => {
  const login = new LoginProvider();
  let app: INestApplication<App>;

  const createProduct = (token?: string) => {
    const call = request(app.getHttpServer()).post('/products').send(mug);
    return token === undefined ? call : call.set('Authorization', `Bearer ${token}`);
  };

  beforeAll(async () => {
    await login.start();
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    login.stop();
  });

  it('allows an admin to change products', async () => {
    await createProduct(login.token(admin)).expect(201);
  });

  it('allows everybody to read products and health', async () => {
    await request(app.getHttpServer()).get('/products').expect(200);
    await request(app.getHttpServer()).get('/health/live').expect(200);
  });

  it('answers 403 for a customer', async () => {
    await createProduct(login.token({ roles: ['customer'] })).expect(403);
  });

  it('protects every way of changing a product', async () => {
    const path = '/products/00000000-0000-4000-8000-000000000000';

    await createProduct().expect(401);
    await request(app.getHttpServer()).patch(path).send({ price: 1 }).expect(401);
    await request(app.getHttpServer()).delete(path).expect(401);
  });

  it.each([
    ['expired', () => login.token(admin, { expiresIn: -10 })],
    ['from another issuer', () => login.token(admin, { issuer: 'https://evil.test' })],
    ['for another API', () => login.token(admin, { audience: 'other-api' })],
    [
      'signed with a different key',
      () => login.token(admin, {}, generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey),
    ],
    [
      'without a signature',
      () => {
        const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
        const [, payload] = login.token(admin).split('.');
        return `${encode({ alg: 'none', typ: 'JWT' })}.${payload}.`;
      },
    ],
    ['that is not a token', () => 'abc'],
  ])('answers 401 for a token %s', async (_, token) => {
    await createProduct(token()).expect(401);
  });
});
