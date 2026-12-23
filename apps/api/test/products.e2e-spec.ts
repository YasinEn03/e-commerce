import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { Cart } from '../src/e-commerce/entity/cart';
import { CartItem } from '../src/e-commerce/entity/cart-item';
import { Product } from '../src/e-commerce/entity/product';
import { ProductImage } from '../src/e-commerce/entity/product-image';
import { ProductVariant } from '../src/e-commerce/entity/product-variant';
import { createTestApp } from './create-test-app';
import { LoginProvider } from './login-provider';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const mug = { title: 'Mug', description: 'Blue', price: 12.5, stock: 3 };

describe('Products (e2e)', () => {
  let app: INestApplication<App>;
  const login = new LoginProvider();
  const api = () =>
    request
      .agent(app.getHttpServer())
      .set('Authorization', `Bearer ${login.token({ roles: ['admin'] })}`);

  async function createProduct(values: object = {}): Promise<Product> {
    const response = await api()
      .post('/products')
      .send({ ...mug, ...values })
      .expect(201);
    return response.body as Product;
  }

  beforeAll(async () => {
    await login.start();
    app = await createTestApp();
  });

  beforeEach(() => app.get(DataSource).query('TRUNCATE "product", "carts" CASCADE'));

  afterAll(async () => {
    await app.close();
    login.stop();
  });

  it('creates a product and reads it back', async () => {
    const created = await createProduct();

    const response = await api().get(`/products/${created.id}`).expect(200);
    expect(response.body).toMatchObject({ ...mug, id: created.id });
  });

  it.each([
    ['a missing title', { title: undefined }],
    ['a negative price', { price: -1 }],
    ['a price with three decimals', { price: 1.234 }],
    ['a price that is not a number', { price: 'abc' }],
    ['a price too large for the column', { price: 100_000_000 }],
    ['a stock with decimals', { stock: 1.5 }],
    ['an unknown field', { id: UNKNOWN_ID }],
  ])('rejects %s', async (_, values) => {
    await api()
      .post('/products')
      .send({ ...mug, ...values })
      .expect(400);
  });

  it('changes only the fields that were sent', async () => {
    const { id } = await createProduct();

    const response = await api().patch(`/products/${id}`).send({ price: 9.99 }).expect(200);
    expect(response.body).toMatchObject({ ...mug, price: 9.99 });

    const stored = await api().get(`/products/${id}`).expect(200);
    expect(stored.body).toMatchObject({ ...mug, price: 9.99 });
  });

  it('does not allow a required field to be set to null', async () => {
    const { id } = await createProduct();

    await api().patch(`/products/${id}`).send({ title: null }).expect(400);
  });

  it('returns the requested page', async () => {
    for (const title of ['A', 'B', 'C']) {
      await createProduct({ title });
    }

    const response = await api().get('/products?page=2&limit=2').expect(200);
    expect(response.body).toMatchObject({ total: 3, page: 2, limit: 2, items: [{ title: 'A' }] });
  });

  it('rejects a page size above the limit', async () => {
    await api().get('/products?limit=101').expect(400);
  });

  it('deletes a product together with its images', async () => {
    const product = await createProduct();
    const images = app.get(DataSource).getRepository(ProductImage);
    await images.save({ product, url: 'https://example.com/mug.png' });

    await api().delete(`/products/${product.id}`).expect(204);

    await api().get(`/products/${product.id}`).expect(404);
    expect(await images.count()).toBe(0);
  });

  it('keeps a product that is in a cart', async () => {
    const product = await createProduct();
    const { manager } = app.get(DataSource);
    const variant = await manager.save(ProductVariant, { product, sku: 'MUG-1' });
    const cart = await manager.save(Cart, { currency: 'EUR', totalNet: '0', totalGross: '0' });
    await manager.save(CartItem, {
      cart,
      variant,
      quantity: 1,
      unitPrice: '12.50',
      lineTotal: '12.50',
    });

    await api().delete(`/products/${product.id}`).expect(409);
    await api().get(`/products/${product.id}`).expect(200);
  });

  it('answers 404 for unknown and 400 for malformed ids', async () => {
    await api().get(`/products/${UNKNOWN_ID}`).expect(404);
    await api().patch(`/products/${UNKNOWN_ID}`).send({ price: 1 }).expect(404);
    await api().delete(`/products/${UNKNOWN_ID}`).expect(404);
    await api().get('/products/not-an-id').expect(400);
  });
});
