import { formatDayMonth } from '../../../../shared/time/asuncion-clock.js';
import {
  DEFAULT_CYCLE_WEEKS,
  TARGET_PERCENTAGE,
  type CalculateDashboardInput,
  type DashboardHabitRow,
  type WeeklyDashboard,
} from '../models/weekly-dashboard.model.js';

const DONE_EMOJI = '🟩';
const EMPTY_EMOJI = '⬜';
const DAY_HEADERS = 'L  M  X  J  V  S  D';

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export const calculateWeeklyDashboard = (
  input: CalculateDashboardInput,
): WeeklyDashboard => {
  const {
    weekNumber,
    totalWeeks = DEFAULT_CYCLE_WEEKS,
    bounds,
    habits,
    completedLogs,
  } = input;

  const daySetByHabit = new Map<number, Set<string>>();
  for (const log of completedLogs) {
    if (!log.completed) {
      continue;
    }
    let dates = daySetByHabit.get(log.habitId);
    if (!dates) {
      dates = new Set<string>();
      daySetByHabit.set(log.habitId, dates);
    }
    dates.add(log.logDate);
  }

  let totalEffective = 0;
  let totalTarget = 0;

  const rows: DashboardHabitRow[] = habits.map((habit) => {
    const completedDates = daySetByHabit.get(habit.id) ?? new Set<string>();
    const days = bounds.days.map((day) => completedDates.has(day));
    const rawCount = days.filter(Boolean).length;
    const effectiveCount = Math.min(rawCount, habit.weeklyTarget);

    totalEffective += effectiveCount;
    totalTarget += habit.weeklyTarget;

    return {
      habitId: habit.id,
      slug: habit.slug,
      label: habit.label,
      days,
      rawCount,
      effectiveCount,
      target: habit.weeklyTarget,
    };
  });

  const percentage =
    totalTarget > 0 ? Math.round((totalEffective / totalTarget) * 100) : 0;

  return {
    weekNumber,
    totalWeeks,
    bounds,
    rows,
    totalEffective,
    totalTarget,
    percentage,
  };
};

export const renderDashboardHtml = (
  dashboard: WeeklyDashboard,
  titlePrefix = '📊 DASHBOARD',
): string => {
  const startLabel = formatDayMonth(dashboard.bounds.start);
  const endLabel = formatDayMonth(dashboard.bounds.end);
  const headerLine = `${titlePrefix} — Semana ${dashboard.weekNumber}/${dashboard.totalWeeks} (${startLabel} - ${endLabel})`;

  const labelWidth = Math.max(
    9,
    ...dashboard.rows.map((row) => row.label.length + 1),
  );
  const gridHeader = `${' '.repeat(labelWidth + 1)}${DAY_HEADERS}`;

  const gridLines = dashboard.rows.map((row) => {
    const safeLabel = escapeHtml(row.label).padEnd(labelWidth, ' ');
    const cells = row.days
      .map((done) => (done ? DONE_EMOJI : EMPTY_EMOJI))
      .join(' ');
    return `${safeLabel} ${cells}  (${row.rawCount}/${row.target})`;
  });

  const preBlock = [gridHeader, ...gridLines].join('\n');
  const footerLine = `🎯 Ejecución: ${dashboard.percentage}% (${dashboard.totalEffective}/${dashboard.totalTarget}) — Meta: ${TARGET_PERCENTAGE}%+`;

  return `${headerLine}\n\n<pre>${preBlock}</pre>\n\n${footerLine}`;
};
