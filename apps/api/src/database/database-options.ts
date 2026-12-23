import { join } from 'node:path';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { DatabaseEnvironment } from '../config/environment';
import { entities } from './entities';

/** Shared by the running API and the migration commands, so both see the same schema. */
export function databaseOptions(environment: DatabaseEnvironment): PostgresConnectionOptions {
  return {
    type: 'postgres',
    host: environment.DB_HOST,
    port: environment.DB_PORT,
    username: environment.DB_USERNAME,
    password: environment.DB_PASSWORD,
    database: environment.DB_NAME,
    ssl: environment.DB_SSL === 'true',
    entities,
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    // Tables change only through migrations.
    synchronize: false,
    // gen_random_uuid() is built into Postgres, so no extension has to be installed.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  };
}
