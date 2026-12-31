import type { StateKey } from '../models/bot-state.model.js';

export const BOT_STATE_REPOSITORY = Symbol('BOT_STATE_REPOSITORY');

export interface BotStateRepositoryPort {
  get(key: StateKey): Promise<string | null>;
  set(key: StateKey, value: string): Promise<void>;
}
