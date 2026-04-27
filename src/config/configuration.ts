export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  http: {
    host: string;
    port: number;
    corsOrigin: string;
    publicBaseUrl: string;
  };
  database: {
    url: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    db: number;
    keyPrefix: string;
  };
  bullmq: {
    prefix: string;
  };
  telegram: {
    botToken: string;
    webhookSecret: string;
    updatesMode: 'webhook' | 'polling';
  };
  max: {
    botToken: string;
    webhookSecret: string;
  };
}

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV as AppConfig['nodeEnv'],
  http: {
    host: process.env.HOST ?? '0.0.0.0',
    port: Number(process.env.PORT ?? 3000),
    corsOrigin: process.env.CORS_ORIGIN ?? '',
    publicBaseUrl: process.env.PUBLIC_BASE_URL ?? 'https://thehookarea.fvds.ru',
  },
  database: {
    url: process.env.DATABASE_URL ?? '',
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    db: Number(process.env.REDIS_DB ?? 0),
    keyPrefix: process.env.REDIS_KEY_PREFIX ?? 'bot:',
  },
  bullmq: {
    prefix: process.env.BULLMQ_PREFIX ?? 'bot',
  },
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET ?? '',
    updatesMode:
      (process.env.TELEGRAM_UPDATES_MODE as 'webhook' | 'polling') ?? 'webhook',
  },
  max: {
    botToken: process.env.MAX_BOT_TOKEN ?? '',
    webhookSecret: process.env.MAX_WEBHOOK_SECRET ?? '',
  },
});
