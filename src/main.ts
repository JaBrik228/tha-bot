import { Logger, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { Logger as PinoLogger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { AppConfig } from './config/configuration';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: false,
      trustProxy: true,
    }),
    { bufferLogs: true },
  );

  app.useLogger(app.get(PinoLogger));
  app.enableShutdownHooks();
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  const config = app.get(ConfigService<AppConfig, true>);
  const corsOrigin = config.get('http.corsOrigin', { infer: true });

  await app.register(helmet);
  await app.register(cors, {
    origin: corsOrigin === '' ? false : corsOrigin,
  });

  const host = config.get('http.host', { infer: true });
  const port = config.get('http.port', { infer: true });

  await app.listen({ host, port });

  Logger.log(`HTTP server is listening on http://${host}:${port}`, 'Bootstrap');
}

void bootstrap();
