import type { WeekBounds } from '../../../../shared/time/asuncion-clock.js';
import type { DailyLogModel } from './daily-log.model.js';
import type { HabitModel } from './habit.model.js';

export const DEFAULT_CYCLE_WEEKS = 12;
export const TARGET_PERCENTAGE = 85;

export interface DashboardHabitRow {
  habitId: number;
  slug: string;
  label: string;
  days: readonly boolean[];
  rawCount: number;
  effectiveCount: number;
  target: number;
}

export interface WeeklyDashboard {
  weekNumber: number;
  totalWeeks: number;
  bounds: WeekBounds;
  rows: readonly DashboardHabitRow[];
  totalEffective: number;
  totalTarget: number;
  percentage: number;
}

export interface CalculateDashboardInput {
  weekNumber: number;
  totalWeeks?: number;
  bounds: WeekBounds;
  habits: readonly Pick<HabitModel, 'id' | 'slug' | 'label' | 'weeklyTarget'>[];
  completedLogs: readonly Pick<
    DailyLogModel,
    'logDate' | 'habitId' | 'completed'
  >[];
}
