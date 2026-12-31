import {
  APP_TIMEZONE,
  dayIndexMon0,
  formatDayMonth,
  isDateInRange,
  todayStr,
  weekBounds,
  yesterdayStr,
} from './asuncion-clock.js';

describe('asuncion-clock (America/Asuncion)', () => {
  it('uses America/Asuncion as the application timezone', () => {
    expect(APP_TIMEZONE).toBe('America/Asuncion');
  });

  describe('midnight boundary (local vs UTC)', () => {
    it('keeps 23:59 local as previous day even when UTC is already next day', () => {
      // 2027-01-05 02:59 UTC === 2027-01-04 23:59 America/Asuncion (UTC-3)
      const instant = new Date('2027-01-05T02:59:00.000Z');
      expect(todayStr(instant)).toBe('2027-01-04');
      expect(yesterdayStr(instant)).toBe('2027-01-03');
    });

    it('advances to the next day at 00:01 local', () => {
      // 2027-01-05 03:01 UTC === 2027-01-05 00:01 America/Asuncion (UTC-3)
      const instant = new Date('2027-01-05T03:01:00.000Z');
      expect(todayStr(instant)).toBe('2027-01-05');
      expect(yesterdayStr(instant)).toBe('2027-01-04');
    });

    it('respects fake system timers for no-arg todayStr() and yesterdayStr()', () => {
      vi.useFakeTimers();
      try {
        vi.setSystemTime(new Date('2027-01-06T02:30:00.000Z')); // 2027-01-05 23:30 local
        expect(todayStr()).toBe('2027-01-05');
        expect(yesterdayStr()).toBe('2027-01-04');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('dayIndexMon0', () => {
    it('maps Monday to 0 and Sunday to 6', () => {
      expect(dayIndexMon0('2027-01-04')).toBe(0); // Monday
      expect(dayIndexMon0('2027-01-05')).toBe(1); // Tuesday
      expect(dayIndexMon0('2027-01-10')).toBe(6); // Sunday
    });

    it('handles Sunday 23:59 local before rolling over to Monday', () => {
      // 2027-01-11 02:59 UTC === 2027-01-10 23:59 local (Sunday)
      expect(dayIndexMon0(new Date('2027-01-11T02:59:00.000Z'))).toBe(6);
      // 2027-01-11 03:01 UTC === 2027-01-11 00:01 local (Monday)
      expect(dayIndexMon0(new Date('2027-01-11T03:01:00.000Z'))).toBe(0);
    });
  });

  describe('weekBounds', () => {
    it('returns Monday..Sunday bounds and 7 ISO days', () => {
      const bounds = weekBounds('2027-01-07'); // Thursday
      expect(bounds.start).toBe('2027-01-04');
      expect(bounds.end).toBe('2027-01-10');
      expect(bounds.days).toEqual([
        '2027-01-04',
        '2027-01-05',
        '2027-01-06',
        '2027-01-07',
        '2027-01-08',
        '2027-01-09',
        '2027-01-10',
      ]);
    });

    it('transitions cleanly from Sunday 23:59 to Monday 00:01 local', () => {
      const sundayLate = new Date('2027-01-11T02:59:00.000Z');
      const mondayEarly = new Date('2027-01-11T03:01:00.000Z');

      expect(weekBounds(sundayLate)).toMatchObject({
        start: '2027-01-04',
        end: '2027-01-10',
      });
      expect(weekBounds(mondayEarly)).toMatchObject({
        start: '2027-01-11',
        end: '2027-01-17',
      });
    });
  });

  describe('formatDayMonth & isDateInRange', () => {
    it('formats dates as DD/MM in America/Asuncion', () => {
      expect(formatDayMonth('2027-01-05')).toBe('05/01');
      expect(formatDayMonth(new Date('2027-01-05T02:59:00.000Z'))).toBe(
        '04/01',
      );
    });

    it('checks inclusive date ranges', () => {
      expect(isDateInRange('2027-01-04', '2027-01-04', '2027-01-10')).toBe(
        true,
      );
      expect(isDateInRange('2027-01-10', '2027-01-04', '2027-01-10')).toBe(
        true,
      );
      expect(isDateInRange('2027-01-03', '2027-01-04', '2027-01-10')).toBe(
        false,
      );
      expect(isDateInRange('2027-01-11', '2027-01-04', '2027-01-10')).toBe(
        false,
      );
    });

    it('throws a clear error for invalid dates', () => {
      expect(() => todayStr('not-a-date')).toThrowError(
        /Invalid date input for America\/Asuncion/,
      );
    });
  });
});
