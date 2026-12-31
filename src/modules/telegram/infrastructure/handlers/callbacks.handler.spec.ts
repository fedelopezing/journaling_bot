import type { Context } from 'grammy';
import { weekBounds } from '../../../../shared/time/asuncion-clock.js';
import { CallbacksHandler } from './callbacks.handler.js';

const habits = [
  { id: 1, slug: 'trabajo', label: 'Trabajo', weeklyTarget: 5, active: true },
  { id: 2, slug: 'entreno', label: 'Entreno', weeklyTarget: 5, active: true },
];

describe('CallbacksHandler', () => {
  const telegramBot = {
    getBot: vi.fn(),
    editMessageTextSafe: vi.fn(),
  };
  const toggleHabit = { execute: vi.fn() };
  const listActiveHabits = { execute: vi.fn() };
  const getCompletedHabitIds = { execute: vi.fn() };
  const getWeeklyDashboard = { execute: vi.fn() };
  const getBotState = { getNumber: vi.fn() };

  let handler: CallbacksHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    // 2027-01-06 15:00 UTC === 2027-01-06 12:00 America/Asuncion (Wednesday)
    vi.setSystemTime(new Date('2027-01-06T15:00:00.000Z'));

    handler = new CallbacksHandler(
      telegramBot as never,
      toggleHabit as never,
      listActiveHabits as never,
      getCompletedHabitIds as never,
      getWeeklyDashboard as never,
      getBotState as never,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('toggles habit, edits keyboard, and updates pinned dashboard when date is in current week', async () => {
    toggleHabit.execute.mockResolvedValue({
      habit: habits[0],
      completed: true,
    });
    listActiveHabits.execute.mockResolvedValue(habits);
    getCompletedHabitIds.execute.mockResolvedValue(new Set([1]));
    getBotState.getNumber.mockResolvedValue(99);
    getWeeklyDashboard.execute.mockResolvedValue({
      weekNumber: 1,
      totalWeeks: 12,
      bounds: weekBounds('2027-01-06'),
      rows: [
        {
          habitId: 1,
          slug: 'trabajo',
          label: 'Trabajo',
          days: [false, false, true, false, false, false, false],
          rawCount: 1,
          effectiveCount: 1,
          target: 5,
        },
      ],
      totalEffective: 1,
      totalTarget: 5,
      percentage: 20,
    });

    const answerCallbackQuery = vi.fn().mockResolvedValue(undefined);
    const editMessageReplyMarkup = vi.fn().mockResolvedValue(undefined);
    const ctx = {
      callbackQuery: { data: 't:2027-01-06:trabajo' },
      answerCallbackQuery,
      editMessageReplyMarkup,
    } as unknown as Context;

    await handler.handleCallback(ctx);

    expect(toggleHabit.execute).toHaveBeenCalledWith('2027-01-06', 'trabajo');
    expect(answerCallbackQuery).toHaveBeenCalledWith({
      text: 'Guardado ✓',
    });
    expect(editMessageReplyMarkup).toHaveBeenCalledOnce();
    expect(telegramBot.editMessageTextSafe).toHaveBeenCalledWith(
      99,
      expect.stringContaining('20% (1/5)'),
      { parse_mode: 'HTML' },
    );
  });

  it('updates button without modifying pinned dashboard when date is from previous week', async () => {
    toggleHabit.execute.mockResolvedValue({
      habit: habits[0],
      completed: false,
    });
    listActiveHabits.execute.mockResolvedValue(habits);
    getCompletedHabitIds.execute.mockResolvedValue(new Set());

    const answerCallbackQuery = vi.fn().mockResolvedValue(undefined);
    const editMessageReplyMarkup = vi.fn().mockResolvedValue(undefined);
    const ctx = {
      callbackQuery: { data: 't:2027-01-03:trabajo' }, // Sunday of previous week
      answerCallbackQuery,
      editMessageReplyMarkup,
    } as unknown as Context;

    await handler.handleCallback(ctx);

    expect(toggleHabit.execute).toHaveBeenCalledWith('2027-01-03', 'trabajo');
    expect(answerCallbackQuery).toHaveBeenCalledWith({
      text: 'Desmarcado',
    });
    expect(editMessageReplyMarkup).toHaveBeenCalledOnce();
    expect(telegramBot.editMessageTextSafe).not.toHaveBeenCalled();
  });

  it('replies with ForceReply prompt embedding date for note callback', async () => {
    const answerCallbackQuery = vi.fn().mockResolvedValue(undefined);
    const reply = vi.fn().mockResolvedValue(undefined);
    const ctx = {
      callbackQuery: { data: 'n:2027-01-05' },
      answerCallbackQuery,
      reply,
    } as unknown as Context;

    await handler.handleCallback(ctx);

    expect(answerCallbackQuery).toHaveBeenCalledOnce();
    expect(reply).toHaveBeenCalledWith(
      '📝 Nota del 2027-01-05 — respondé a este mensaje:',
      { reply_markup: { force_reply: true } },
    );
  });

  it('answers gracefully on malformed callback_data', async () => {
    const answerCallbackQuery = vi.fn().mockResolvedValue(undefined);
    const ctx = {
      callbackQuery: { data: 'bad-payload' },
      answerCallbackQuery,
    } as unknown as Context;

    await handler.handleCallback(ctx);

    expect(answerCallbackQuery).toHaveBeenCalledWith({
      text: 'Botón inválido',
    });
    expect(toggleHabit.execute).not.toHaveBeenCalled();
  });
});
