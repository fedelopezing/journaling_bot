import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { NotePersistenceError } from '../../../domain/errors/journaling.error.js';
import type { DailyNoteModel } from '../../../domain/models/daily-note.model.js';
import type { DailyNoteRepositoryPort } from '../../../domain/ports/daily-note.repository.port.js';
import { DailyNoteOrmEntity } from '../entities/daily-note.orm-entity.js';

@Injectable()
export class TypeOrmDailyNoteRepository implements DailyNoteRepositoryPort {
  constructor(
    @InjectRepository(DailyNoteOrmEntity)
    private readonly repo: Repository<DailyNoteOrmEntity>,
  ) {}

  async append(logDate: string, text: string): Promise<DailyNoteModel> {
    const rows = (await this.repo.query(
      `
        INSERT INTO daily_notes (log_date, note)
        VALUES ($1, $2)
        ON CONFLICT (log_date) DO UPDATE
        SET note = daily_notes.note || E'\\n' || EXCLUDED.note
        RETURNING log_date AS "logDate", note, created_at AS "createdAt"
      `,
      [logDate, text],
    )) as DailyNoteModel[];

    const saved = rows[0];
    if (!saved) {
      throw new NotePersistenceError(logDate);
    }
    return saved;
  }

  findByDate(logDate: string): Promise<DailyNoteModel | null> {
    return this.repo.findOneBy({ logDate });
  }

  findLatest(limit: number): Promise<DailyNoteModel[]> {
    return this.repo.find({
      order: { logDate: 'DESC' },
      take: limit,
    });
  }

  findInRange(startDate: string, endDate: string): Promise<DailyNoteModel[]> {
    return this.repo.find({
      where: {
        logDate: Between(startDate, endDate),
      },
      order: { logDate: 'ASC' },
    });
  }
}
