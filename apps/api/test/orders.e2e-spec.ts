import { setTimeout as sleep } from 'node:timers/promises';
import { INestApplication, INestApplicationContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { Order } from '../src/e-commerce/entity/order';
import { OutboxMessage } from '../src/e-commerce/entity/outbox-message';
import { Payment } from '../src/e-commerce/entity/payment';
import { Product } from '../src/e-commerce/entity/product';
import { OrderProcessor } from '../src/worker/order-processor';
import { OrderQueue } from '../src/worker/order-queue';
import { OutboxRelay } from '../src/worker/outbox-relay';
import { WorkerModule } from '../src/worker/worker.module';
import { WorkerService } from '../src/worker/worker.service';
import { createTestApp } from './create-test-app';
import { LoginProvider } from './login-provider';
import { MemoryQueue } from './memory-queue';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const address = { line1: 'Kaiserstr. 1', city: 'Karlsruhe', countryCode: 'DE', zip: '76131' };

describe('Orders (e2e)', () => {
  const login = new LoginProvider();
  let app: INestApplication<App>;
  let database: DataSource;

  const as = (sub: string, ...roles: string[]) =>
    request
      .agent(app.getHttpServer())
      .set('Authorization', `Bearer ${login.token({ sub, roles })}`);

  const createProduct = (values: Partial<Product> = {}) =>
    database.getRepository(Product).save({ title: 'Mug', price: 11.9, stock: 3, ...values });

  const stockOf = async ({ id }: Product) =>
    (await database.getRepository(Product).findOneByOrFail({ id })).stock;

  const orderOf = (...items: [Product, number][]) => ({
    billing: address,
    shipping: address,
    items: items.map(([product, quantity]) => ({ productId: product.id, quantity })),
  });

  async function placeOrder(...items: [Product, number][]): Promise<Order> {
    const response = await as('anna')
      .post('/orders')
      .send(orderOf(...items))
      .expect(201);
    return response.body as Order;
  }

  beforeAll(async () => {
    await login.start();
    app = await createTestApp();
    database = app.get(DataSource);
  });

  beforeEach(() => database.query('TRUNCATE "product", "orders", "outbox_messages" CASCADE'));

  afterAll(async () => {
    await app.close();
    login.stop();
  });

  describe('placing an order', () => {
    it('calculates the price, reserves the stock and saves a message', async () => {
      const mug = await createProduct();
      const plate = await createProduct({ title: 'Plate', price: 5 });

      const order = await placeOrder([mug, 2], [plate, 1]);

      expect(order).toMatchObject({
        status: 'pending',
        customerId: 'anna',
        subTotal: 28.8,
        taxTotal: 4.6,
        grandTotal: 28.8,
      });
      expect(await stockOf(mug)).toBe(1);
      expect(await stockOf(plate)).toBe(2);
      expect(await database.getRepository(OutboxMessage).find()).toMatchObject([
        { body: { type: 'order.created', orderId: order.id } },
      ]);
    });

    it('changes nothing if one of the products is sold out', async () => {
      const mug = await createProduct();
      const plate = await createProduct({ title: 'Plate', stock: 0 });

      await as('anna')
        .post('/orders')
        .send(orderOf([mug, 1], [plate, 1]))
        .expect(409);

      expect(await stockOf(mug)).toBe(3);
      expect(await database.getRepository(Order).count()).toBe(0);
      expect(await database.getRepository(OutboxMessage).count()).toBe(0);
    });

    it('never sells more than there is, even with simultaneous orders', async () => {
      const mug = await createProduct({ stock: 3 });

      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          as('anna')
            .post('/orders')
            .send(orderOf([mug, 1])),
        ),
      );

      const statuses = responses.map(({ status }) => status);
      expect(statuses.filter((status) => status === 201)).toHaveLength(3);
      expect(statuses.filter((status) => status === 409)).toHaveLength(7);
      expect(await stockOf(mug)).toBe(0);
    });

    it('does not block itself if orders list the same products in a different order', async () => {
      const mug = await createProduct({ stock: 100 });
      const plate = await createProduct({ stock: 100 });

      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, index) =>
          as('anna')
            .post('/orders')
            .send(index % 2 ? orderOf([mug, 1], [plate, 1]) : orderOf([plate, 1], [mug, 1])),
        ),
      );

      expect(responses.every(({ status }) => status === 201)).toBe(true);
    });

    it('does not sell unknown or inactive products', async () => {
      const hidden = await createProduct({ isActive: false });

      await as('anna')
        .post('/orders')
        .send(orderOf([hidden, 1]))
        .expect(404);
      await as('anna')
        .post('/orders')
        .send(orderOf([{ id: UNKNOWN_ID } as Product, 1]))
        .expect(404);
    });

    it('rejects incomplete orders', async () => {
      const mug = await createProduct();
      const valid = orderOf([mug, 1]);
      const send = (order: object) => as('anna').post('/orders').send(order).expect(400);

      await send({ ...valid, items: [] });
      await send({ ...valid, billing: undefined });
      await send({ ...valid, shipping: { ...address, zip: '' } });
      await send(orderOf([mug, 0]));
      await send(orderOf([mug, 1], [mug, 1]));
      // The customer must not be able to choose the price.
      await send({ ...valid, items: [{ ...valid.items[0], unitPrice: 0.01 }] });
    });
  });

  describe('reading orders', () => {
    it('shows an order to its customer and to admins only', async () => {
      const { id } = await placeOrder([await createProduct(), 1]);

      const own = await as('anna').get(`/orders/${id}`).expect(200);
      expect(own.body).toMatchObject({ id, items: [{ titleSnapshot: 'Mug', quantity: 1 }] });
      await as('ben').get(`/orders/${id}`).expect(404);
      await as('carla', 'admin').get(`/orders/${id}`).expect(200);
      await request(app.getHttpServer()).get(`/orders/${id}`).expect(401);

      expect((await as('anna').get('/orders').expect(200)).body).toMatchObject({ total: 1 });
      expect((await as('ben').get('/orders').expect(200)).body).toMatchObject({ total: 0 });
      expect((await as('carla', 'admin').get('/orders')).body).toMatchObject({ total: 1 });
    });

    it('keeps a product that was ordered', async () => {
      const mug = await createProduct();
      await placeOrder([mug, 1]);

      await as('carla', 'admin').delete(`/products/${mug.id}`).expect(409);
    });
  });

  describe('processing orders', () => {
    let queue: MemoryQueue;
    let worker: INestApplicationContext;

    // Without the endless loops, so each test decides what happens when.
    beforeEach(async () => {
      queue = new MemoryQueue();
      const module = await Test.createTestingModule({ imports: [WorkerModule] })
        .overrideProvider(OrderQueue)
        .useValue(queue)
        .overrideProvider(WorkerService)
        .useValue({})
        .compile();
      worker = await module.init();
    });

    afterEach(() => worker.close());

    it('takes the payment only once, even if the message arrives twice', async () => {
      const { id } = await placeOrder([await createProduct(), 1]);
      const processor = worker.get(OrderProcessor);

      await Promise.all([processor.process(id), processor.process(id)]);

      const order = await as('anna').get(`/orders/${id}`).expect(200);
      expect(order.body).toMatchObject({
        status: 'paid',
        payments: [{ status: 'captured', amount: 11.9, currency: 'EUR' }],
      });
      expect(await database.getRepository(Payment).count()).toBe(1);
    });

    it('cancels the order and returns the stock if the payment is declined', async () => {
      const car = await createProduct({ title: 'Car', price: 20_000 });
      const { id } = await placeOrder([car, 2]);
      expect(await stockOf(car)).toBe(1);

      const processor = worker.get(OrderProcessor);
      await processor.process(id);
      await processor.process(id);

      const order = await as('anna').get(`/orders/${id}`).expect(200);
      expect(order.body).toMatchObject({ status: 'cancelled', payments: [{ status: 'failed' }] });
      expect(await stockOf(car)).toBe(3);
    });

    it('keeps the message while the queue is down and sends it later', async () => {
      const { id } = await placeOrder([await createProduct(), 1]);
      const relay = worker.get(OutboxRelay);

      queue.isDown = true;
      await expect(relay.sendPending()).rejects.toThrow('queue is down');
      expect(await database.getRepository(OutboxMessage).count()).toBe(1);

      queue.isDown = false;
      expect(await relay.sendPending()).toBe(1);
      expect(queue.messages.map(({ body }) => JSON.parse(body) as unknown)).toEqual([
        { type: 'order.created', orderId: id },
      ]);
      expect(await relay.sendPending()).toBe(0);
    });
  });

  it('processes an order completely, and leaves broken messages in the queue', async () => {
    const queue = new MemoryQueue();
    await queue.send('not json');
    const module = await Test.createTestingModule({ imports: [WorkerModule] })
      .overrideProvider(OrderQueue)
      .useValue(queue)
      .compile();
    const worker = await module.init();
    try {
      const { id } = await placeOrder([await createProduct(), 1]);

      let status = 'pending';
      for (let attempt = 0; attempt < 50 && status === 'pending'; attempt++) {
        await sleep(100);
        status = ((await as('anna').get(`/orders/${id}`)).body as Order).status;
      }
      expect(status).toBe('paid');
    } finally {
      // Ends the loops. The test would hang here if that didn't work.
      await worker.close();
    }
    expect(queue.messages.map(({ body }) => body)).toEqual(['not json']);
  });
});
