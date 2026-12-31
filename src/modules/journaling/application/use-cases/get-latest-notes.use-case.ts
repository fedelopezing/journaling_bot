import { Inject, Injectable } from '@nestjs/common';
import type { DailyNoteModel } from '../../domain/models/daily-note.model.js';
import {
  DAILY_NOTE_REPOSITORY,
  type DailyNoteRepositoryPort,
} from '../../domain/ports/daily-note.repository.port.js';

@Injectable()
export class GetLatestNotesUseCase {
  constructor(
    @Inject(DAILY_NOTE_REPOSITORY)
    private readonly noteRepo: DailyNoteRepositoryPort,
  ) {}

  execute(limit = 5): Promise<DailyNoteModel[]> {
    return this.noteRepo.findLatest(limit);
  }
}
