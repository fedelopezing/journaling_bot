import { weekBounds } from '../../../shared/time/asuncion-clock.js';
import { JournalingCron } from './journaling.cron.js';

const habits = [
  { id: 1, slug: 'trabajo', label: 'Trabajo', weeklyTarget: 5, active: true },
  { id: 2, slug: 'entreno', label: 'Entreno', weeklyTarget: 5, active: true },
];

describe('JournalingCron', () => {
  const sendMessage = vi.fn().mockResolvedValue(undefined);
  const telegramBot = {
    getBot: () => ({ api: { sendMessage } }),
    getChatId: () => '123456789',
    editMessageTextSafe: vi.fn().mockResolvedValue(true),
  };
  const getBotState = {
    getCurrentWeek: vi.fn(),
    getNumber: vi.fn(),
  };
  const setBotState = {
    setCurrentWeek: vi.fn().mockResolvedValue(undefined),
  };
  const listActiveHabits = { execute: vi.fn() };
  const getCompletedHabitIds = { execute: vi.fn() };
  const getWeeklyDashboard = { execute: vi.fn() };
  const getNotesInRange = { execute: vi.fn() };

  let cron: JournalingCron;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // 2027-01-11 11:00 UTC === 2027-01-11 08:00 America/Asuncion (Monday)
    vi.setSystemTime(new Date('2027-01-11T11:00:00.000Z'));

    cron = new JournalingCron(
      telegramBot as never,
      getBotState as never,
      setBotState as never,
      listActiveHabits as never,
      getCompletedHabitIds as never,
      getWeeklyDashboard as never,
      getNotesInRange as never,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends daily check-in with inline keyboard for today in America/Asuncion', async () => {
    listActiveHabits.execute.mockResolvedValue(habits);
    getCompletedHabitIds.execute.mockResolvedValue(new Set([1]));

    await cron.sendDailyCheckin();

    expect(getCompletedHabitIds.execute).toHaveBeenCalledWith('2027-01-11');
    expect(sendMessage).toHaveBeenCalledWith(
      '123456789',
      '📋 Check-in del 11/01 (2027-01-11)',
      expect.objectContaining({
        reply_markup: expect.anything(),
      }),
    );
  });

  it('closes previous week, posts notes, increments current_week, and refreshes pinned dashboard', async () => {
    getBotState.getCurrentWeek.mockResolvedValue(3);
    getBotState.getNumber.mockResolvedValue(77);
    getWeeklyDashboard.execute
      .mockResolvedValueOnce({
        weekNumber: 3,
        totalWeeks: 12,
        bounds: weekBounds('2027-01-10'),
        rows: [],
        totalEffective: 9,
        totalTarget: 10,
        percentage: 90,
      })
      .mockResolvedValueOnce({
        weekNumber: 4,
        totalWeeks: 12,
        bounds: weekBounds('2027-01-11'),
        rows: [],
        totalEffective: 0,
        totalTarget: 10,
        percentage: 0,
      });
    getNotesInRange.execute.mockResolvedValue([
      {
        logDate: '2027-01-08',
        note: 'Gran avance en NestJS',
        createdAt: new Date(),
      },
    ]);

    await cron.closeWeeklyCycle();

    expect(getNotesInRange.execute).toHaveBeenCalledWith(
      '2027-01-04',
      '2027-01-10',
    );
    expect(sendMessage).toHaveBeenCalledWith(
      '123456789',
      expect.stringMatching(
        /🏁 Cierre — Semana 3\/12[\s\S]*Meta semanal cumplida \(90%\)[\s\S]*Gran avance en NestJS/,
      ),
      { parse_mode: 'HTML' },
    );
    expect(setBotState.setCurrentWeek).toHaveBeenCalledWith(4);
    expect(telegramBot.editMessageTextSafe).toHaveBeenCalledWith(
      77,
      expect.stringContaining('Semana 4/12'),
      { parse_mode: 'HTML' },
    );
  });

  it('announces end of 12-week cycle and resets week counter to 1', async () => {
    getBotState.getCurrentWeek.mockResolvedValue(12);
    getBotState.getNumber.mockResolvedValue(null);
    getWeeklyDashboard.execute.mockResolvedValue({
      weekNumber: 12,
      totalWeeks: 12,
      bounds: weekBounds('2027-01-10'),
      rows: [],
      totalEffective: 10,
      totalTarget: 15,
      percentage: 67,
    });
    getNotesInRange.execute.mockResolvedValue([]);

    await cron.closeWeeklyCycle();

    expect(sendMessage).toHaveBeenCalledWith(
      '123456789',
      expect.stringMatching(
        /Sin notas esta semana\.[\s\S]*Fin del ciclo de 12 semanas/,
      ),
      { parse_mode: 'HTML' },
    );
    expect(setBotState.setCurrentWeek).toHaveBeenCalledWith(1);
    expect(telegramBot.editMessageTextSafe).not.toHaveBeenCalled();
  });
});
