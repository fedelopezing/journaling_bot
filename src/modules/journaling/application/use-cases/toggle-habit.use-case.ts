import { Inject, Injectable } from '@nestjs/common';
import { HabitNotFoundError } from '../../domain/errors/journaling.error.js';
import type { ToggleHabitResult } from '../../domain/models/habit.model.js';
import {
  DAILY_LOG_REPOSITORY,
  type DailyLogRepositoryPort,
} from '../../domain/ports/daily-log.repository.port.js';
import {
  HABIT_REPOSITORY,
  type HabitRepositoryPort,
} from '../../domain/ports/habit.repository.port.js';

@Injectable()
export class ToggleHabitUseCase {
  constructor(
    @Inject(HABIT_REPOSITORY)
    private readonly habitRepo: HabitRepositoryPort,
    @Inject(DAILY_LOG_REPOSITORY)
    private readonly dailyLogRepo: DailyLogRepositoryPort,
  ) {}

  async execute(logDate: string, slug: string): Promise<ToggleHabitResult> {
    const habit = await this.habitRepo.findActiveBySlug(slug);
    if (!habit) {
      throw new HabitNotFoundError(slug);
    }

    const existing = await this.dailyLogRepo.findByDateAndHabit(
      logDate,
      habit.id,
    );
    if (!existing) {
      await this.dailyLogRepo.upsertCompleted(logDate, habit.id);
      return { habit, completed: true };
    }

    const nextCompleted = !existing.completed;
    await this.dailyLogRepo.updateCompleted(existing.id, nextCompleted);

    return { habit, completed: nextCompleted };
  }
}
