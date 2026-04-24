import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

import { AppConfig } from '../../config/configuration';
import { REDIS_CLIENT } from './redis.constants';

export const redisProvider = {
  provide: REDIS_CLIENT,
  inject: [ConfigService],
  useFactory: (config: ConfigService<AppConfig, true>): Redis => {
    const redis = config.get('redis', { infer: true });

    return new Redis({
      host: redis.host,
      port: redis.port,
      password: redis.password,
      db: redis.db,
      keyPrefix: redis.keyPrefix,
      maxRetriesPerRequest: null,
    });
  },
};
