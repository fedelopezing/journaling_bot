import { validateEnv } from './env.validation.js';

const validBaseEnv = (): Record<string, unknown> => ({
  TELEGRAM_BOT_TOKEN: '123456:ABC-DEF',
  TELEGRAM_CHAT_ID: '123456789',
  DATABASE_HOST: '127.0.0.1',
  DATABASE_PORT: '5432',
  DATABASE_NAME: 'metas_2027',
  DATABASE_USER: 'postgres',
  DATABASE_PASSWORD: 'secret',
});

describe('validateEnv', () => {
  it('parses valid configuration and applies defaults', () => {
    const env = validateEnv(validBaseEnv());

    expect(env).toEqual({
      NODE_ENV: 'development',
      TZ: 'America/Asuncion',
      PORT: 3000,
      TELEGRAM_BOT_TOKEN: '123456:ABC-DEF',
      TELEGRAM_CHAT_ID: '123456789',
      DATABASE_HOST: '127.0.0.1',
      DATABASE_PORT: 5432,
      DATABASE_NAME: 'metas_2027',
      DATABASE_USER: 'postgres',
      DATABASE_PASSWORD: 'secret',
    });
  });

  it('throws with a clear message listing all missing required variables', () => {
    expect(() => validateEnv({})).toThrowError(
      /Invalid environment configuration:[\s\S]*TELEGRAM_BOT_TOKEN[\s\S]*TELEGRAM_CHAT_ID[\s\S]*DATABASE_HOST[\s\S]*DATABASE_NAME[\s\S]*DATABASE_USER[\s\S]*DATABASE_PASSWORD/,
    );
  });

  it('rejects non-numeric TELEGRAM_CHAT_ID', () => {
    expect(() =>
      validateEnv({
        ...validBaseEnv(),
        TELEGRAM_CHAT_ID: 'not-a-number',
      }),
    ).toThrowError(/TELEGRAM_CHAT_ID must be a numeric Telegram chat ID/);
  });

  it('rejects invalid DATABASE_PORT and PORT', () => {
    expect(() =>
      validateEnv({
        ...validBaseEnv(),
        DATABASE_PORT: '70000',
        PORT: 'abc',
      }),
    ).toThrowError(
      /PORT must be an integer between 1 and 65535[\s\S]*DATABASE_PORT must be an integer between 1 and 65535/,
    );
  });

  it('rejects invalid NODE_ENV', () => {
    expect(() =>
      validateEnv({
        ...validBaseEnv(),
        NODE_ENV: 'staging',
      }),
    ).toThrowError(/NODE_ENV must be one of/);
  });
});
