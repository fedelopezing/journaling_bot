import { Inject, Injectable } from '@nestjs/common';
import {
  STATE_KEYS,
  type StateKey,
} from '../../domain/models/bot-state.model.js';
import {
  BOT_STATE_REPOSITORY,
  type BotStateRepositoryPort,
} from '../../domain/ports/bot-state.repository.port.js';

@Injectable()
export class GetBotStateUseCase {
  constructor(
    @Inject(BOT_STATE_REPOSITORY)
    private readonly stateRepo: BotStateRepositoryPort,
  ) {}

  execute(key: StateKey): Promise<string | null> {
    return this.stateRepo.get(key);
  }

  async getNumber(key: StateKey): Promise<number | null> {
    const raw = await this.stateRepo.get(key);
    if (raw === null) {
      return null;
    }
    const parsed = Number(raw);
    return Number.isInteger(parsed) ? parsed : null;
  }

  async getCurrentWeek(): Promise<number> {
    const week = await this.getNumber(STATE_KEYS.CURRENT_WEEK);
    if (week === null || week < 1) {
      return 1;
    }
    return week;
  }
}
