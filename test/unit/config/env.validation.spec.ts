import { envValidationSchema } from '@/config/env.validation';

const baseEnv = {
  DATABASE_URL: 'postgresql://bot:bot_password@localhost:5432/bot_backend',
};

describe('envValidationSchema', () => {
  it('requires TELEGRAM_BOT_TOKEN in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      TELEGRAM_BOT_TOKEN: '',
    });

    expect(error?.details.map((detail) => detail.path.join('.'))).toContain(
      'TELEGRAM_BOT_TOKEN',
    );
  });

  it('allows an empty TELEGRAM_BOT_TOKEN outside production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'development',
      TELEGRAM_BOT_TOKEN: '',
    });

    expect(error).toBeUndefined();
  });

  it('requires webhook secrets in production webhook mode', () => {
    const { error } = envValidationSchema.validate(
      {
        ...baseEnv,
        NODE_ENV: 'production',
        TELEGRAM_BOT_TOKEN: 'telegram-token',
        TELEGRAM_UPDATES_MODE: 'webhook',
        MAX_BOT_TOKEN: 'max-token',
      },
      {
        abortEarly: false,
      },
    );

    expect(error?.details.map((detail) => detail.path.join('.'))).toEqual(
      expect.arrayContaining(['TELEGRAM_WEBHOOK_SECRET', 'MAX_WEBHOOK_SECRET']),
    );
  });

  it('allows Telegram polling in production without a Telegram webhook secret', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      TELEGRAM_BOT_TOKEN: 'telegram-token',
      TELEGRAM_UPDATES_MODE: 'polling',
      TELEGRAM_WEBHOOK_SECRET: '',
      MAX_BOT_TOKEN: 'max-token',
      MAX_WEBHOOK_SECRET: 'max-secret',
    });

    expect(error).toBeUndefined();
  });
});
