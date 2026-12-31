export type NodeEnvironment = 'development' | 'production' | 'test';

export interface EnvConfig {
  NODE_ENV: NodeEnvironment;
  TZ: string;
  PORT: number;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_CHAT_ID: string;
  DATABASE_HOST: string;
  DATABASE_PORT: number;
  DATABASE_NAME: string;
  DATABASE_USER: string;
  DATABASE_PASSWORD: string;
}

const VALID_NODE_ENVS: readonly NodeEnvironment[] = [
  'development',
  'production',
  'test',
];

const isNodeEnvironment = (value: string): value is NodeEnvironment =>
  (VALID_NODE_ENVS as readonly string[]).includes(value);

const readNonEmptyString = (
  config: Record<string, unknown>,
  key: string,
  errors: string[],
): string => {
  const raw = config[key];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    errors.push(`${key} is required and must be a non-empty string`);
    return '';
  }
  return raw.trim();
};

const readPort = (
  config: Record<string, unknown>,
  key: string,
  fallback: number,
  errors: string[],
): number => {
  const raw = config[key];
  if (raw === undefined || raw === null || raw === '') {
    return fallback;
  }
  const value =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? Number(raw.trim())
        : Number.NaN;
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    errors.push(`${key} must be an integer between 1 and 65535`);
    return fallback;
  }
  return value;
};

const readNodeEnv = (
  config: Record<string, unknown>,
  errors: string[],
): NodeEnvironment => {
  const raw = config['NODE_ENV'];
  if (raw === undefined || raw === null || raw === '') {
    return 'development';
  }
  if (typeof raw !== 'string') {
    errors.push(
      `NODE_ENV must be one of: ${VALID_NODE_ENVS.join(', ')} (expected string)`,
    );
    return 'development';
  }
  const value = raw.trim();
  if (!isNodeEnvironment(value)) {
    errors.push(
      `NODE_ENV must be one of: ${VALID_NODE_ENVS.join(', ')} (got "${value}")`,
    );
    return 'development';
  }
  return value;
};

const readTimezone = (config: Record<string, unknown>): string => {
  const raw = config['TZ'];
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return 'America/Asuncion';
  }
  return raw.trim();
};

export const validateEnv = (config: Record<string, unknown>): EnvConfig => {
  const errors: string[] = [];

  const NODE_ENV = readNodeEnv(config, errors);
  const TZ = readTimezone(config);
  const PORT = readPort(config, 'PORT', 3000, errors);

  const TELEGRAM_BOT_TOKEN = readNonEmptyString(
    config,
    'TELEGRAM_BOT_TOKEN',
    errors,
  );
  const TELEGRAM_CHAT_ID = readNonEmptyString(
    config,
    'TELEGRAM_CHAT_ID',
    errors,
  );
  if (TELEGRAM_CHAT_ID && !/^-?\d+$/.test(TELEGRAM_CHAT_ID)) {
    errors.push('TELEGRAM_CHAT_ID must be a numeric Telegram chat ID');
  }

  const DATABASE_HOST = readNonEmptyString(config, 'DATABASE_HOST', errors);
  const DATABASE_PORT = readPort(config, 'DATABASE_PORT', 5432, errors);
  const DATABASE_NAME = readNonEmptyString(config, 'DATABASE_NAME', errors);
  const DATABASE_USER = readNonEmptyString(config, 'DATABASE_USER', errors);
  const DATABASE_PASSWORD = readNonEmptyString(
    config,
    'DATABASE_PASSWORD',
    errors,
  );

  if (errors.length > 0) {
    throw new Error(
      `Invalid environment configuration:\n${errors.map((e) => `- ${e}`).join('\n')}`,
    );
  }

  return {
    NODE_ENV,
    TZ,
    PORT,
    TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID,
    DATABASE_HOST,
    DATABASE_PORT,
    DATABASE_NAME,
    DATABASE_USER,
    DATABASE_PASSWORD,
  };
};
