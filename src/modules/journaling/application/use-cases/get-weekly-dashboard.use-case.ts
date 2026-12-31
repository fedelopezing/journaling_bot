import { Inject, Injectable } from '@nestjs/common';
import {
  weekBounds,
  type DateInput,
} from '../../../../shared/time/asuncion-clock.js';
import { STATE_KEYS } from '../../domain/models/bot-state.model.js';
import type { WeeklyDashboard } from '../../domain/models/weekly-dashboard.model.js';
import {
  BOT_STATE_REPOSITORY,
  type BotStateRepositoryPort,
} from '../../domain/ports/bot-state.repository.port.js';
import {
  DAILY_LOG_REPOSITORY,
  type DailyLogRepositoryPort,
} from '../../domain/ports/daily-log.repository.port.js';
import {
  HABIT_REPOSITORY,
  type HabitRepositoryPort,
} from '../../domain/ports/habit.repository.port.js';
import {
  calculateWeeklyDashboard,
  renderDashboardHtml,
} from '../../domain/services/weekly-dashboard.calculator.js';

@Injectable()
export class GetWeeklyDashboardUseCase {
  constructor(
    @Inject(HABIT_REPOSITORY)
    private readonly habitRepo: HabitRepositoryPort,
    @Inject(DAILY_LOG_REPOSITORY)
    private readonly dailyLogRepo: DailyLogRepositoryPort,
    @Inject(BOT_STATE_REPOSITORY)
    private readonly stateRepo: BotStateRepositoryPort,
  ) {}

  async execute(
    date?: DateInput,
    weekNumber?: number,
  ): Promise<WeeklyDashboard> {
    const bounds = weekBounds(date);
    const [habits, completedLogs, resolvedWeek] = await Promise.all([
      this.habitRepo.findActive(),
      this.dailyLogRepo.findCompletedInRange(bounds.start, bounds.end),
      weekNumber !== undefined
        ? Promise.resolve(weekNumber)
        : this.resolveCurrentWeek(),
    ]);

    return calculateWeeklyDashboard({
      weekNumber: resolvedWeek,
      bounds,
      habits,
      completedLogs,
    });
  }

  async renderHtml(
    date?: DateInput,
    weekNumber?: number,
    titlePrefix?: string,
  ): Promise<string> {
    const dashboard = await this.execute(date, weekNumber);
    return renderDashboardHtml(dashboard, titlePrefix);
  }

  private async resolveCurrentWeek(): Promise<number> {
    const raw = await this.stateRepo.get(STATE_KEYS.CURRENT_WEEK);
    if (raw === null) {
      return 1;
    }
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  }
}
