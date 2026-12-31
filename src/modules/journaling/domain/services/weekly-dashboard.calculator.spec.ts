import { weekBounds } from '../../../../shared/time/asuncion-clock.js';
import {
  calculateWeeklyDashboard,
  renderDashboardHtml,
} from './weekly-dashboard.calculator.js';

const baseHabits = [
  { id: 1, slug: 'trabajo', label: 'Trabajo', weeklyTarget: 5, active: true },
  { id: 2, slug: 'entreno', label: 'Entreno', weeklyTarget: 5, active: true },
  { id: 3, slug: 'ingles', label: 'Inglés', weeklyTarget: 5, active: true },
];

describe('weekly-dashboard.calculator', () => {
  const bounds = weekBounds('2027-01-06'); // 2027-01-04 .. 2027-01-10

  it('returns 0% and empty cells for an empty week', () => {
    const dashboard = calculateWeeklyDashboard({
      weekNumber: 1,
      bounds,
      habits: baseHabits,
      completedLogs: [],
    });

    expect(dashboard.percentage).toBe(0);
    expect(dashboard.totalEffective).toBe(0);
    expect(dashboard.totalTarget).toBe(15);
    for (const row of dashboard.rows) {
      expect(row.rawCount).toBe(0);
      expect(row.effectiveCount).toBe(0);
      expect(row.days.every((d) => d === false)).toBe(true);
    }
  });

  it('returns 100% when every habit hits its weekly target', () => {
    const completedLogs = baseHabits.flatMap((habit) =>
      bounds.days.slice(0, 5).map((logDate) => ({
        logDate,
        habitId: habit.id,
        completed: true,
      })),
    );

    const dashboard = calculateWeeklyDashboard({
      weekNumber: 2,
      bounds,
      habits: baseHabits,
      completedLogs,
    });

    expect(dashboard.percentage).toBe(100);
    expect(dashboard.totalEffective).toBe(15);
    expect(dashboard.totalTarget).toBe(15);
  });

  it('caps weekly percentage contribution at weeklyTarget while keeping real count (6/5)', () => {
    const completedLogs = [
      ...bounds.days.slice(0, 6).map((logDate) => ({
        logDate,
        habitId: 1,
        completed: true,
      })),
      { logDate: '2027-01-04', habitId: 2, completed: true },
      { logDate: '2027-01-06', habitId: 2, completed: true },
    ];

    const dashboard = calculateWeeklyDashboard({
      weekNumber: 1,
      bounds,
      habits: baseHabits,
      completedLogs,
    });

    expect(dashboard.rows[0].rawCount).toBe(6);
    expect(dashboard.rows[0].effectiveCount).toBe(5);
    expect(dashboard.rows[1].rawCount).toBe(2);
    expect(dashboard.rows[2].rawCount).toBe(0);
    expect(dashboard.totalEffective).toBe(7); // 5 + 2 + 0 (NOT 8)
    expect(dashboard.totalTarget).toBe(15);
    expect(dashboard.percentage).toBe(47);
  });

  it('renders aligned HTML <pre> block with emojis and real counts', () => {
    const completedLogs = [
      ...bounds.days.slice(0, 6).map((logDate) => ({
        logDate,
        habitId: 1,
        completed: true,
      })),
      { logDate: '2027-01-04', habitId: 2, completed: true },
      { logDate: '2027-01-06', habitId: 2, completed: true },
      { logDate: '2027-01-04', habitId: 3, completed: true },
    ];

    const dashboard = calculateWeeklyDashboard({
      weekNumber: 1,
      bounds,
      habits: baseHabits,
      completedLogs,
    });

    const html = renderDashboardHtml(dashboard);

    expect(html).toContain('📊 DASHBOARD — Semana 1/12 (04/01 - 10/01)');
    expect(html).toContain('<pre>');
    expect(html).toContain('</pre>');
    expect(html).toContain('L  M  X  J  V  S  D');
    expect(html).toContain('Trabajo   🟩 🟩 🟩 🟩 🟩 🟩 ⬜  (6/5)');
    expect(html).toContain('Entreno   🟩 ⬜ 🟩 ⬜ ⬜ ⬜ ⬜  (2/5)');
    expect(html).toContain('Inglés    🟩 ⬜ ⬜ ⬜ ⬜ ⬜ ⬜  (1/5)');
    expect(html).toContain('🎯 Ejecución: 53% (8/15) — Meta: 85%+');
  });
});
