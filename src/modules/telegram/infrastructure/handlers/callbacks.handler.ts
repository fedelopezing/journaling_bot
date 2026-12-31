import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import type { Context } from 'grammy';
import {
  isDateInRange,
  weekBounds,
} from '../../../../shared/time/asuncion-clock.js';
import { GetBotStateUseCase } from '../../../journaling/application/use-cases/get-bot-state.use-case.js';
import { GetCompletedHabitIdsUseCase } from '../../../journaling/application/use-cases/get-completed-habit-ids.use-case.js';
import { GetWeeklyDashboardUseCase } from '../../../journaling/application/use-cases/get-weekly-dashboard.use-case.js';
import { ListActiveHabitsUseCase } from '../../../journaling/application/use-cases/list-active-habits.use-case.js';
import { ToggleHabitUseCase } from '../../../journaling/application/use-cases/toggle-habit.use-case.js';
import { STATE_KEYS } from '../../../journaling/domain/models/bot-state.model.js';
import { InvalidCallbackDataError } from '../../domain/errors/invalid-callback-data.error.js';
import { formatDashboardHtml } from '../formatters/dashboard-html.formatter.js';
import {
  buildCheckinKeyboard,
  parseCallbackData,
} from '../keyboards/checkin.keyboard.js';
import {
  isMessageNotModifiedError,
  TelegramBotService,
} from '../telegram-bot.service.js';

@Injectable()
export class CallbacksHandler implements OnModuleInit {
  private readonly logger = new Logger(CallbacksHandler.name);

  constructor(
    private readonly telegramBot: TelegramBotService,
    private readonly toggleHabit: ToggleHabitUseCase,
    private readonly listActiveHabits: ListActiveHabitsUseCase,
    private readonly getCompletedHabitIds: GetCompletedHabitIdsUseCase,
    private readonly getWeeklyDashboard: GetWeeklyDashboardUseCase,
    private readonly getBotState: GetBotStateUseCase,
  ) {}

  onModuleInit(): void {
    const bot = this.telegramBot.getBot();
    bot.on('callback_query:data', (ctx) => this.handleCallback(ctx));
  }

  async handleCallback(ctx: Context): Promise<void> {
    const data = ctx.callbackQuery?.data;
    if (!data) {
      return;
    }

    let parsed: ReturnType<typeof parseCallbackData>;
    try {
      parsed = parseCallbackData(data);
    } catch (error) {
      if (error instanceof InvalidCallbackDataError) {
        this.logger.warn(error.message);
        await ctx.answerCallbackQuery({ text: 'Botón inválido' });
        return;
      }
      throw error;
    }

    if (parsed.kind === 'note') {
      await ctx.answerCallbackQuery();
      await ctx.reply(`📝 Nota del ${parsed.date} — respondé a este mensaje:`, {
        reply_markup: { force_reply: true },
      });
      return;
    }

    await this.handleToggle(ctx, parsed.date, parsed.slug);
  }

  private async handleToggle(
    ctx: Context,
    date: string,
    slug: string,
  ): Promise<void> {
    const { completed } = await this.toggleHabit.execute(date, slug);
    await ctx.answerCallbackQuery({
      text: completed ? 'Guardado ✓' : 'Desmarcado',
    });

    const [habits, completedIds] = await Promise.all([
      this.listActiveHabits.execute(),
      this.getCompletedHabitIds.execute(date),
    ]);

    const keyboard = buildCheckinKeyboard(date, habits, completedIds);
    try {
      await ctx.editMessageReplyMarkup({ reply_markup: keyboard });
    } catch (error) {
      if (!isMessageNotModifiedError(error)) {
        throw error;
      }
    }

    const currentBounds = weekBounds();
    if (!isDateInRange(date, currentBounds.start, currentBounds.end)) {
      return;
    }

    const pinnedWeekMsgId = await this.getBotState.getNumber(
      STATE_KEYS.PINNED_WEEK_MSG_ID,
    );
    if (pinnedWeekMsgId === null) {
      return;
    }

    const dashboard = await this.getWeeklyDashboard.execute();
    const html = formatDashboardHtml(dashboard);
    await this.telegramBot.editMessageTextSafe(pinnedWeekMsgId, html, {
      parse_mode: 'HTML',
    });
  }
}
