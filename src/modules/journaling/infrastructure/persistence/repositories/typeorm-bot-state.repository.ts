import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { StateKey } from '../../../domain/models/bot-state.model.js';
import type { BotStateRepositoryPort } from '../../../domain/ports/bot-state.repository.port.js';
import { BotStateOrmEntity } from '../entities/bot-state.orm-entity.js';

@Injectable()
export class TypeOrmBotStateRepository implements BotStateRepositoryPort {
  constructor(
    @InjectRepository(BotStateOrmEntity)
    private readonly repo: Repository<BotStateOrmEntity>,
  ) {}

  async get(key: StateKey): Promise<string | null> {
    const row = await this.repo.findOneBy({ key });
    return row?.value ?? null;
  }

  async set(key: StateKey, value: string): Promise<void> {
    await this.repo.upsert({ key, value }, ['key']);
  }
}
