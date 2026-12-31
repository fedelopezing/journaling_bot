import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { GrammyError, type Context } from 'grammy';
import {
  formatDayMonth,
  todayStr,
  yesterdayStr,
} from '../../../../shared/time/asuncion-clock.js';
import { GetBotStateUseCase } from '../../../journaling/application/use-cases/get-bot-state.use-case.js';
import { GetCompletedHabitIdsUseCase } from '../../../journaling/application/use-cases/get-completed-habit-ids.use-case.js';
import { GetLatestNotesUseCase } from '../../../journaling/application/use-cases/get-latest-notes.use-case.js';
import { GetWeeklyDashboardUseCase } from '../../../journaling/application/use-cases/get-weekly-dashboard.use-case.js';
import { ListActiveHabitsUseCase } from '../../../journaling/application/use-cases/list-active-habits.use-case.js';
import { SetBotStateUseCase } from '../../../journaling/application/use-cases/set-bot-state.use-case.js';
import { STATE_KEYS } from '../../../journaling/domain/models/bot-state.model.js';
import {
  escapeTelegramHtml,
  formatDashboardHtml,
} from '../formatters/dashboard-html.formatter.js';
import { buildCheckinKeyboard } from '../keyboards/checkin.keyboard.js';
import { TelegramBotService } from '../telegram-bot.service.js';

const DEFAULT_GOALS_PLACEHOLDER =
  'Sin objetivos cargados todavía.\nUsá /meta seguido de tus objetivos del mes.';

const isMessageNotFoundError = (error: unknown): boolean =>
  error instanceof GrammyError &&
  error.error_code === 400 &&
  error.description.toLowerCase().includes('message to edit not found');

const formatGoalsMessage = (rawText: string): string =>
  `🎯 <b>OBJETIVOS DEL MES</b>\n\n${escapeTelegramHtml(rawText)}`;

@Injectable()
export class CommandsHandler implements OnModuleInit {
  private readonly logger = new Logger(CommandsHandler.name);

  constructor(
    private readonly telegramBot: TelegramBotService,
    private readonly getBotState: GetBotStateUseCase,
    private readonly setBotState: SetBotStateUseCase,
    private readonly listActiveHabits: ListActiveHabitsUseCase,
    private readonly getCompletedHabitIds: GetCompletedHabitIdsUseCase,
    private readonly getWeeklyDashboard: GetWeeklyDashboardUseCase,
    private readonly getLatestNotes: GetLatestNotesUseCase,
  ) {}

  onModuleInit(): void {
    const bot = this.telegramBot.getBot();

    bot.command('start', (ctx) => this.handleStart(ctx));
    bot.command('meta', (ctx) => this.handleMeta(ctx));
    bot.command('hoy', (ctx) => this.sendCheckinForDate(ctx, todayStr()));
    bot.command('ayer', (ctx) => this.sendCheckinForDate(ctx, yesterdayStr()));
    bot.command('resumen', (ctx) => this.handleResumen(ctx));
  }

  async handleStart(ctx: Context): Promise<void> {
    const savedGoals =
      (await this.getBotState.execute(STATE_KEYS.GOALS_TEXT)) ??
      DEFAULT_GOALS_PLACEHOLDER;
    const goalsHtml = formatGoalsMessage(savedGoals);

    const dashboard = await this.getWeeklyDashboard.execute();
    const dashboardHtml = formatDashboardHtml(dashboard);

    await this.upsertPinnedMessage(
      ctx,
      STATE_KEYS.PINNED_GOALS_MSG_ID,
      goalsHtml,
    );
    await this.upsertPinnedMessage(
      ctx,
      STATE_KEYS.PINNED_WEEK_MSG_ID,
      dashboardHtml,
    );

    await ctx.reply('✅ Bot activo y mensajes fijados sincronizados.');
  }

  async handleMeta(ctx: Context): Promise<void> {
    const raw = ctx.message?.text ?? '';
    const text = raw.replace(/^\/meta(?:@\w+)?\s*/i, '').trim();

    if (!text) {
      await ctx.reply(
        'Usá /meta seguido de tus objetivos del mes (soporta varias líneas).',
      );
      return;
    }

    await this.setBotState.execute(STATE_KEYS.GOALS_TEXT, text);
    await this.upsertPinnedMessage(
      ctx,
      STATE_KEYS.PINNED_GOALS_MSG_ID,
      formatGoalsMessage(text),
    );

    await ctx.reply('✅ Objetivos del mes actualizados.');
  }

  async sendCheckinForDate(ctx: Context, date: string): Promise<void> {
    const [habits, completedIds] = await Promise.all([
      this.listActiveHabits.execute(),
      this.getCompletedHabitIds.execute(date),
    ]);

    const keyboard = buildCheckinKeyboard(date, habits, completedIds);
    await ctx.reply(`📋 Check-in del ${formatDayMonth(date)} (${date})`, {
      reply_markup: keyboard,
    });
  }

  async handleResumen(ctx: Context): Promise<void> {
    const [dashboard, notes] = await Promise.all([
      this.getWeeklyDashboard.execute(),
      this.getLatestNotes.execute(5),
    ]);

    const dashboardHtml = formatDashboardHtml(dashboard);
    const notesBlock =
      notes.length === 0
        ? 'Sin notas registradas todavía.'
        : notes
            .map(
              (n) =>
                `• <b>${formatDayMonth(n.logDate)}</b>: ${escapeTelegramHtml(n.note)}`,
            )
            .join('\n');

    await ctx.reply(
      `${dashboardHtml}\n\n📝 <b>Últimas notas</b>\n${notesBlock}`,
      {
        parse_mode: 'HTML',
      },
    );
  }

  private async upsertPinnedMessage(
    ctx: Context,
    stateKey:
      | typeof STATE_KEYS.PINNED_GOALS_MSG_ID
      | typeof STATE_KEYS.PINNED_WEEK_MSG_ID,
    html: string,
  ): Promise<number> {
    const existingId = await this.getBotState.getNumber(stateKey);
    if (existingId !== null) {
      try {
        await this.telegramBot.editMessageTextSafe(existingId, html, {
          parse_mode: 'HTML',
        });
        return existingId;
      } catch (error) {
        if (!isMessageNotFoundError(error)) {
          throw error;
        }
        this.logger.warn(
          `Pinned message ${existingId} (${stateKey}) not found, recreating`,
        );
      }
    }

    const sent = await ctx.reply(html, { parse_mode: 'HTML' });
    await this.telegramBot
      .getBot()
      .api.pinChatMessage(this.telegramBot.getChatId(), sent.message_id, {
        disable_notification: true,
      });
    await this.setBotState.execute(stateKey, String(sent.message_id));

    return sent.message_id;
  }
}
