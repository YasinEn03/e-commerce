import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { createTestApp } from './create-test-app';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(() => app.close());

  it('is live and ready while the database is reachable', async () => {
    await request(app.getHttpServer()).get('/health/live').expect(200, { status: 'ok' });

    const ready = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(ready.body).toMatchObject({ status: 'ok', info: { database: { status: 'up' } } });
  });

  it('stays live but is not ready without the database', async () => {
    const database = app.get(DataSource);
    await database.destroy();
    try {
      await request(app.getHttpServer()).get('/health/live').expect(200);
      await request(app.getHttpServer()).get('/health/ready').expect(503);
    } finally {
      await database.initialize();
    }
  });
});
