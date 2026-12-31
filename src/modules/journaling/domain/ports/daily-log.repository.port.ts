import type { DailyLogModel } from '../models/daily-log.model.js';

export const DAILY_LOG_REPOSITORY = Symbol('DAILY_LOG_REPOSITORY');

export interface DailyLogRepositoryPort {
  findCompletedByDate(logDate: string): Promise<DailyLogModel[]>;
  findCompletedInRange(
    startDate: string,
    endDate: string,
  ): Promise<DailyLogModel[]>;
  findByDateAndHabit(
    logDate: string,
    habitId: number,
  ): Promise<DailyLogModel | null>;
  upsertCompleted(logDate: string, habitId: number): Promise<void>;
  updateCompleted(id: number, completed: boolean): Promise<void>;
}
