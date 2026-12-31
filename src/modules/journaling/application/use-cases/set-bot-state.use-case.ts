import { Inject, Injectable } from '@nestjs/common';
import { InvalidWeekNumberError } from '../../domain/errors/journaling.error.js';
import {
  STATE_KEYS,
  type StateKey,
} from '../../domain/models/bot-state.model.js';
import {
  BOT_STATE_REPOSITORY,
  type BotStateRepositoryPort,
} from '../../domain/ports/bot-state.repository.port.js';

@Injectable()
export class SetBotStateUseCase {
  constructor(
    @Inject(BOT_STATE_REPOSITORY)
    private readonly stateRepo: BotStateRepositoryPort,
  ) {}

  execute(key: StateKey, value: string): Promise<void> {
    return this.stateRepo.set(key, value);
  }

  async setCurrentWeek(week: number): Promise<void> {
    if (!Number.isInteger(week) || week < 1) {
      throw new InvalidWeekNumberError(week);
    }
    await this.stateRepo.set(STATE_KEYS.CURRENT_WEEK, String(week));
  }
}
