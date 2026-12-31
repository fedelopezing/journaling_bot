import type { HabitModel } from '../models/habit.model.js';

export const HABIT_REPOSITORY = Symbol('HABIT_REPOSITORY');

export interface HabitRepositoryPort {
  findActive(): Promise<HabitModel[]>;
  findActiveBySlug(slug: string): Promise<HabitModel | null>;
}
