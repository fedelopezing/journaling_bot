import { Inject, Injectable } from '@nestjs/common';
import { EmptyNoteError } from '../../domain/errors/journaling.error.js';
import type { DailyNoteModel } from '../../domain/models/daily-note.model.js';
import {
  DAILY_NOTE_REPOSITORY,
  type DailyNoteRepositoryPort,
} from '../../domain/ports/daily-note.repository.port.js';

@Injectable()
export class AppendDailyNoteUseCase {
  constructor(
    @Inject(DAILY_NOTE_REPOSITORY)
    private readonly noteRepo: DailyNoteRepositoryPort,
  ) {}

  execute(logDate: string, text: string): Promise<DailyNoteModel> {
    const trimmed = text.trim();
    if (!trimmed) {
      return Promise.reject(new EmptyNoteError());
    }
    return this.noteRepo.append(logDate, trimmed);
  }
}
