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
});
