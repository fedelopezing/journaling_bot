import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DataSource } from 'typeorm';
import { AppDataSource } from '../../../../../config/typeorm.config.js';
import { HabitOrmEntity } from '../entities/habit.orm-entity.js';

export interface SeedHabitInput {
  slug: string;
  label: string;
  weeklyTarget: number;
  active: boolean;
}

export const INITIAL_HABITS: readonly SeedHabitInput[] = [
  { slug: 'trabajo', label: 'Trabajo', weeklyTarget: 5, active: true },
  { slug: 'entreno', label: 'Entreno', weeklyTarget: 5, active: true },
  { slug: 'ingles', label: 'Inglés', weeklyTarget: 5, active: true },
];

export const seedHabits = async (dataSource: DataSource): Promise<void> => {
  await dataSource
    .createQueryBuilder()
    .insert()
    .into(HabitOrmEntity)
    .values([...INITIAL_HABITS])
    .orIgnore()
    .execute();
};

const isDirectExecution = (): boolean => {
  const entrypoint = process.argv[1];
  if (!entrypoint) {
    return false;
  }
  return resolve(entrypoint) === resolve(fileURLToPath(import.meta.url));
};

if (isDirectExecution()) {
  try {
    await AppDataSource.initialize();
    await seedHabits(AppDataSource);
    console.log(
      'Seeded initial habits idempotently (trabajo, entreno, ingles).',
    );
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}
