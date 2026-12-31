import { DateTime } from 'luxon';

export const APP_TIMEZONE = 'America/Asuncion';

export type DateInput = string | Date | DateTime;

export interface WeekBounds {
  start: string;
  end: string;
  days: readonly string[];
}

const ISO_DATE_FORMAT = 'yyyy-MM-dd';
const DAY_MONTH_FORMAT = 'dd/MM';

export const toAsuncionDateTime = (input?: DateInput): DateTime => {
  const dt =
    input === undefined
      ? DateTime.now().setZone(APP_TIMEZONE)
      : typeof input === 'string'
        ? DateTime.fromISO(input, { zone: APP_TIMEZONE })
        : input instanceof Date
          ? DateTime.fromJSDate(input, { zone: APP_TIMEZONE })
          : input.setZone(APP_TIMEZONE);

  if (!dt.isValid) {
    throw new Error(
      `Invalid date input for ${APP_TIMEZONE}: ${String(input)} (${dt.invalidReason ?? 'unknown'})`,
    );
  }

  return dt;
};

export const todayStr = (now?: DateInput): string =>
  toAsuncionDateTime(now).toFormat(ISO_DATE_FORMAT);

export const yesterdayStr = (now?: DateInput): string =>
  toAsuncionDateTime(now).minus({ days: 1 }).toFormat(ISO_DATE_FORMAT);

export const dayIndexMon0 = (date: DateInput): number =>
  toAsuncionDateTime(date).weekday - 1;

export const weekBounds = (date?: DateInput): WeekBounds => {
  const dt = toAsuncionDateTime(date).startOf('day');
  const monday = dt.minus({ days: dt.weekday - 1 });
  const days = Array.from({ length: 7 }, (_, offset) =>
    monday.plus({ days: offset }).toFormat(ISO_DATE_FORMAT),
  );

  return {
    start: days[0],
    end: days[6],
    days,
  };
};

export const formatDayMonth = (date: DateInput): string =>
  toAsuncionDateTime(date).toFormat(DAY_MONTH_FORMAT);

export const isDateInRange = (
  date: string,
  start: string,
  end: string,
): boolean => date >= start && date <= end;
