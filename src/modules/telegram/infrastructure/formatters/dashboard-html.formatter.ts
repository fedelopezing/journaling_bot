import { formatDayMonth } from '../../../../shared/time/asuncion-clock.js';
import {
  TARGET_PERCENTAGE,
  type WeeklyDashboard,
} from '../../../journaling/domain/models/weekly-dashboard.model.js';

const DONE_EMOJI = '🟩';
const EMPTY_EMOJI = '⬜';
const DAY_HEADERS = 'L  M  X  J  V  S  D';

export const escapeTelegramHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export const formatDashboardHtml = (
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
    const safeLabel = escapeTelegramHtml(row.label).padEnd(labelWidth, ' ');
    const cells = row.days
      .map((done) => (done ? DONE_EMOJI : EMPTY_EMOJI))
      .join(' ');
    return `${safeLabel} ${cells}  (${row.rawCount}/${row.target})`;
  });

  const preBlock = [gridHeader, ...gridLines].join('\n');
  const footerLine = `🎯 Ejecución: ${dashboard.percentage}% (${dashboard.totalEffective}/${dashboard.totalTarget}) — Meta: ${TARGET_PERCENTAGE}%+`;

  return `${headerLine}\n\n<pre>${preBlock}</pre>\n\n${footerLine}`;
};
