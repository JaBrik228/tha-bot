import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { ChannelAdaptersModule } from './channels/channel-adapters.module';
import { AppConfigModule } from './config/app-config.module';
import { ContentModule } from './content';
import { CoreModule } from './core/core.module';
import { HealthModule } from './health/health.module';
import { DbModule } from './infra/db/db.module';
import { QueueModule } from './infra/queue/queue.module';
import { RedisModule } from './infra/redis/redis.module';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        redact: {
          paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'req.headers.x-max-bot-api-secret',
            'req.headers.x-telegram-bot-api-secret-token',
          ],
          censor: '[redacted]',
        },
        transport:
          process.env.NODE_ENV === 'production'
            ? undefined
            : {
                target: 'pino-pretty',
                options: {
                  singleLine: true,
                  translateTime: 'SYS:standard',
                },
              },
      },
    }),
    ContentModule,
    DbModule,
    RedisModule,
    QueueModule,
    CoreModule,
    ChannelAdaptersModule,
    HealthModule,
  ],
})
export class AppModule {}
