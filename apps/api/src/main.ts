import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { Environment } from './config/environment';
import { configureApp } from './configure-app';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  // Finish running requests and close the database when the container is stopped.
  app.enableShutdownHooks();
  configureApp(app);

  const config = new DocumentBuilder()
    .setTitle('E-Commerce')
    .setDescription('Get all your Shop requirements')
    .setVersion('0.1')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const environment = app.get<ConfigService<Environment, true>>(ConfigService);
  await app.listen(environment.get('PORT', { infer: true }));
}
void bootstrap();
