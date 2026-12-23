import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module';
import { validateEnvironment } from './config/environment';
import { databaseOptions } from './database/database-options';
import { ECommerceModule } from './e-commerce/e-commerce.module';
import { HealthModule } from './health/health.module';
import { loggerOptions } from './logger/logger-options';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    // ConfigModule has already loaded .env into process.env when the factories run.
    LoggerModule.forRootAsync({
      useFactory: () => loggerOptions(validateEnvironment(process.env)),
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => databaseOptions(validateEnvironment(process.env)),
    }),
    AuthModule,
    HealthModule,
    ECommerceModule,
  ],
})
export class AppModule {}
