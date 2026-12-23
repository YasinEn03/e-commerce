import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateDatabaseEnvironment } from '../config/environment';
import { databaseOptions } from './database-options';

// Entry point for the TypeORM command line. The API itself uses AppModule.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default new DataSource(databaseOptions(validateDatabaseEnvironment(process.env)));
