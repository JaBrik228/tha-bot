import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';

import { ChannelAdaptersModule } from './channels/channel-adapters.module';
import { AppConfigModule } from './config/app-config.module';
import { CoreModule } from './core/core.module';
import { HealthModule } from './health/health.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { QueueModule } from './infrastructure/queue/queue.module';
import { RedisModule } from './infrastructure/redis/redis.module';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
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
    CoreModule,
    DatabaseModule,
    RedisModule,
    QueueModule,
    ChannelAdaptersModule,
    HealthModule,
  ],
})
export class AppModule {}
