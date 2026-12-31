import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import type { DailyLogModel } from '../../../domain/models/daily-log.model.js';
import type { DailyLogRepositoryPort } from '../../../domain/ports/daily-log.repository.port.js';
import { DailyLogOrmEntity } from '../entities/daily-log.orm-entity.js';

@Injectable()
export class TypeOrmDailyLogRepository implements DailyLogRepositoryPort {
  constructor(
    @InjectRepository(DailyLogOrmEntity)
    private readonly repo: Repository<DailyLogOrmEntity>,
  ) {}

  findCompletedByDate(logDate: string): Promise<DailyLogModel[]> {
    return this.repo.find({
      where: { logDate, completed: true },
    });
  }

  findCompletedInRange(
    startDate: string,
    endDate: string,
  ): Promise<DailyLogModel[]> {
    return this.repo.find({
      where: {
        logDate: Between(startDate, endDate),
        completed: true,
      },
    });
  }

  findByDateAndHabit(
    logDate: string,
    habitId: number,
  ): Promise<DailyLogModel | null> {
    return this.repo.findOneBy({ logDate, habitId });
  }

  async upsertCompleted(logDate: string, habitId: number): Promise<void> {
    await this.repo.upsert({ logDate, habitId, completed: true }, [
      'logDate',
      'habitId',
    ]);
  }

  async updateCompleted(id: number, completed: boolean): Promise<void> {
    await this.repo.update({ id }, { completed });
  }
}
