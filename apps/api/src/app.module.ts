import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnvironment } from './config/environment';
import { databaseOptions } from './database/database-options';
import { ECommerceModule } from './e-commerce/e-commerce.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    // ConfigModule has already loaded .env into process.env at this point.
    TypeOrmModule.forRootAsync({
      useFactory: () => databaseOptions(validateEnvironment(process.env)),
    }),
    HealthModule,
    ECommerceModule,
  ],
})
export class AppModule {}
