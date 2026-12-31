import { join } from 'node:path';
import { DataSource, type DataSourceOptions } from 'typeorm';
import type { EnvConfig } from './env.validation.js';

export type DatabaseEnvConfig = Pick<
  EnvConfig,
  | 'DATABASE_HOST'
  | 'DATABASE_PORT'
  | 'DATABASE_NAME'
  | 'DATABASE_USER'
  | 'DATABASE_PASSWORD'
  | 'NODE_ENV'
>;

export const buildTypeOrmOptions = (
  env: DatabaseEnvConfig,
): DataSourceOptions => ({
  type: 'postgres',
  host: env.DATABASE_HOST,
  port: env.DATABASE_PORT,
  database: env.DATABASE_NAME,
  username: env.DATABASE_USER,
  password: env.DATABASE_PASSWORD,
  synchronize: false,
  logging: env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  entities: [
    join(
      import.meta.dirname,
      '..',
      'modules',
      '*',
      'infrastructure',
      'persistence',
      'entities',
      '*.orm-entity.js',
    ),
  ],
  migrations: [
    join(
      import.meta.dirname,
      '..',
      'modules',
      '*',
      'infrastructure',
      'persistence',
      'migrations',
      '*.js',
    ),
  ],
  migrationsTableName: 'migrations',
});

const readCliEnv = (): DatabaseEnvConfig => {
  const portRaw = process.env['DATABASE_PORT'];
  const parsedPort = portRaw ? Number(portRaw) : 5432;
  const nodeEnv = process.env['NODE_ENV'];

  return {
    DATABASE_HOST: process.env['DATABASE_HOST'] ?? '127.0.0.1',
    DATABASE_PORT: Number.isInteger(parsedPort) ? parsedPort : 5432,
    DATABASE_NAME: process.env['DATABASE_NAME'] ?? 'metas_2027',
    DATABASE_USER: process.env['DATABASE_USER'] ?? 'postgres',
    DATABASE_PASSWORD: process.env['DATABASE_PASSWORD'] ?? '',
    NODE_ENV:
      nodeEnv === 'production' || nodeEnv === 'test' ? nodeEnv : 'development',
  };
};

export const AppDataSource = new DataSource(buildTypeOrmOptions(readCliEnv()));
export default AppDataSource;
