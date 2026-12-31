import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import {
  APP_TIMEZONE,
  formatDayMonth,
  todayStr,
  weekBounds,
  yesterdayStr,
} from '../../../shared/time/asuncion-clock.js';
import { GetBotStateUseCase } from '../../journaling/application/use-cases/get-bot-state.use-case.js';
import { GetCompletedHabitIdsUseCase } from '../../journaling/application/use-cases/get-completed-habit-ids.use-case.js';
import { GetNotesInRangeUseCase } from '../../journaling/application/use-cases/get-notes-in-range.use-case.js';
import { GetWeeklyDashboardUseCase } from '../../journaling/application/use-cases/get-weekly-dashboard.use-case.js';
import { ListActiveHabitsUseCase } from '../../journaling/application/use-cases/list-active-habits.use-case.js';
import { SetBotStateUseCase } from '../../journaling/application/use-cases/set-bot-state.use-case.js';
import { STATE_KEYS } from '../../journaling/domain/models/bot-state.model.js';
import {
  DEFAULT_CYCLE_WEEKS,
  TARGET_PERCENTAGE,
} from '../../journaling/domain/models/weekly-dashboard.model.js';
import {
  escapeTelegramHtml,
  formatDashboardHtml,
} from '../../telegram/infrastructure/formatters/dashboard-html.formatter.js';
import { buildCheckinKeyboard } from '../../telegram/infrastructure/keyboards/checkin.keyboard.js';
import { TelegramBotService } from '../../telegram/infrastructure/telegram-bot.service.js';

@Injectable()
export class JournalingCron {
  private readonly logger = new Logger(JournalingCron.name);

  constructor(
    private readonly telegramBot: TelegramBotService,
    private readonly getBotState: GetBotStateUseCase,
    private readonly setBotState: SetBotStateUseCase,
    private readonly listActiveHabits: ListActiveHabitsUseCase,
    private readonly getCompletedHabitIds: GetCompletedHabitIdsUseCase,
    private readonly getWeeklyDashboard: GetWeeklyDashboardUseCase,
    private readonly getNotesInRange: GetNotesInRangeUseCase,
  ) {}

  @Cron('30 21 * * *', { timeZone: APP_TIMEZONE })
  async sendDailyCheckin(): Promise<void> {
    const date = todayStr();
    const [habits, completedIds] = await Promise.all([
      this.listActiveHabits.execute(),
      this.getCompletedHabitIds.execute(date),
    ]);

    const keyboard = buildCheckinKeyboard(date, habits, completedIds);
    await this.telegramBot
      .getBot()
      .api.sendMessage(
        this.telegramBot.getChatId(),
        `📋 Check-in del ${formatDayMonth(date)} (${date})`,
        { reply_markup: keyboard },
      );

    this.logger.log(`Sent daily check-in for ${date}`);
  }

  @Cron('0 8 * * 1', { timeZone: APP_TIMEZONE })
  async closeWeeklyCycle(): Promise<void> {
    const previousWeekDate = yesterdayStr();
    const previousBounds = weekBounds(previousWeekDate);
    const completedWeek = await this.getBotState.getCurrentWeek();

    const [previousDashboard, notes] = await Promise.all([
      this.getWeeklyDashboard.execute(previousWeekDate, completedWeek),
      this.getNotesInRange.execute(previousBounds.start, previousBounds.end),
    ]);

    const dashboardHtml = formatDashboardHtml(previousDashboard, '🏁 Cierre');
    const goalBadge =
      previousDashboard.percentage >= TARGET_PERCENTAGE
        ? `\n\n✅ Meta semanal cumplida (${previousDashboard.percentage}%).`
        : '';

    const notesBlock =
      notes.length === 0
        ? 'Sin notas esta semana.'
        : notes
            .map(
              (n) =>
                `• <b>${formatDayMonth(n.logDate)}</b>: ${escapeTelegramHtml(n.note)}`,
            )
            .join('\n');

    const cycleEnded = completedWeek >= DEFAULT_CYCLE_WEEKS;
    const cycleNotice = cycleEnded
      ? `\n\n🎉 ¡Fin del ciclo de ${DEFAULT_CYCLE_WEEKS} semanas! Arranca Semana 1/${DEFAULT_CYCLE_WEEKS}.`
      : '';

    const closingHtml = `${dashboardHtml}${goalBadge}\n\n📝 <b>Notas de la semana</b>\n${notesBlock}${cycleNotice}`;

    await this.telegramBot
      .getBot()
      .api.sendMessage(this.telegramBot.getChatId(), closingHtml, {
        parse_mode: 'HTML',
      });

    const nextWeek = cycleEnded ? 1 : completedWeek + 1;
    await this.setBotState.setCurrentWeek(nextWeek);

    const pinnedWeekMsgId = await this.getBotState.getNumber(
      STATE_KEYS.PINNED_WEEK_MSG_ID,
    );
    if (pinnedWeekMsgId !== null) {
      const nextDashboard = await this.getWeeklyDashboard.execute(
        todayStr(),
        nextWeek,
      );
      await this.telegramBot.editMessageTextSafe(
        pinnedWeekMsgId,
        formatDashboardHtml(nextDashboard),
        { parse_mode: 'HTML' },
      );
    }

    this.logger.log(
      `Closed week ${completedWeek}/${DEFAULT_CYCLE_WEEKS}; advanced to week ${nextWeek}`,
    );
  }
}
