import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { validateEnvironment } from '../src/config/environment';
import { configureApp } from '../src/configure-app';

/** Starts the API on an empty database that was set up with the migrations only. */
export async function createTestApp(): Promise<INestApplication<App>> {
  // The database is emptied below, so never do this to one that isn't meant for tests.
  if (!process.env.DB_NAME?.endsWith('_test')) {
    throw new Error('DB_NAME must end with "_test" for end-to-end tests');
  }

  const module = await Test.createTestingModule({ imports: [AppModule] })
    // ConfigModule reads the variables on import, before a test can start its login provider.
    .overrideProvider(ConfigService)
    .useValue(new ConfigService(validateEnvironment(process.env)))
    .compile();
  const app = module.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();

  const database = app.get(DataSource);
  await database.dropDatabase();
  await database.runMigrations();
  return app;
}
