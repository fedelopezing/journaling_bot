import { Inject, Injectable } from '@nestjs/common';
import {
  DAILY_LOG_REPOSITORY,
  type DailyLogRepositoryPort,
} from '../../domain/ports/daily-log.repository.port.js';

@Injectable()
export class GetCompletedHabitIdsUseCase {
  constructor(
    @Inject(DAILY_LOG_REPOSITORY)
    private readonly dailyLogRepo: DailyLogRepositoryPort,
  ) {}

  async execute(logDate: string): Promise<Set<number>> {
    const logs = await this.dailyLogRepo.findCompletedByDate(logDate);
    return new Set(logs.map((log) => log.habitId));
  }
}
