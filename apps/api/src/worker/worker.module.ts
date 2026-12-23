import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { validateWorkerEnvironment } from '../config/environment';
import { databaseOptions } from '../database/database-options';
import { loggerOptions } from '../logger/logger-options';
import { OrderProcessor } from './order-processor';
import { OrderQueue } from './order-queue';
import { OutboxRelay } from './outbox-relay';
import { PaymentProvider } from './payment-provider';
import { SqsOrderQueue } from './sqs-order-queue';
import { WorkerService } from './worker.service';

@Module({
  imports: [
    ConfigModule.forRoot({ validate: validateWorkerEnvironment }),
    LoggerModule.forRootAsync({
      useFactory: () => loggerOptions(validateWorkerEnvironment(process.env)),
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => databaseOptions(validateWorkerEnvironment(process.env)),
    }),
  ],
  providers: [
    { provide: OrderQueue, useClass: SqsOrderQueue },
    OrderProcessor,
    OutboxRelay,
    PaymentProvider,
    WorkerService,
  ],
})
export class WorkerModule {}
