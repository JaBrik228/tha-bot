import * as Joi from 'joi';

const webhookSecretSchema = Joi.string().pattern(/^[A-Za-z0-9_-]{5,256}$/);

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  HOST: Joi.alternatives()
    .try(Joi.string().hostname(), Joi.string().ip())
    .default('0.0.0.0'),
  PORT: Joi.number().port().default(3000),
  LOG_LEVEL: Joi.string()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .default('info'),
  DATABASE_URL: Joi.string()
    .uri({ scheme: ['postgresql', 'postgres'] })
    .required(),
  REDIS_HOST: Joi.string().hostname().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().integer().min(0).default(0),
  REDIS_KEY_PREFIX: Joi.string().default('bot:'),
  BULLMQ_PREFIX: Joi.string().default('bot'),
  CORS_ORIGIN: Joi.string().allow('').default(''),
  PUBLIC_BASE_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .default('https://thehookarea.fvds.ru'),
  TELEGRAM_BOT_TOKEN: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string().required(),
    otherwise: Joi.string().allow('').default(''),
  }),
  TELEGRAM_UPDATES_MODE: Joi.string()
    .valid('webhook', 'polling')
    .default('webhook'),
  TELEGRAM_WEBHOOK_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.when('TELEGRAM_UPDATES_MODE', {
      is: 'webhook',
      then: webhookSecretSchema.required(),
      otherwise: webhookSecretSchema.allow('').default(''),
    }),
    otherwise: webhookSecretSchema.allow('').default(''),
  }),
  MAX_BOT_TOKEN: Joi.when('NODE_ENV', {
    is: 'production',
    then: Joi.string().required(),
    otherwise: Joi.string().allow('').default(''),
  }),
  MAX_WEBHOOK_SECRET: Joi.when('NODE_ENV', {
    is: 'production',
    then: webhookSecretSchema.required(),
    otherwise: webhookSecretSchema.allow('').default(''),
  }),
});
