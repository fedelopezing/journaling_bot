import { Inject, Injectable } from '@nestjs/common';
import type { DailyNoteModel } from '../../domain/models/daily-note.model.js';
import {
  DAILY_NOTE_REPOSITORY,
  type DailyNoteRepositoryPort,
} from '../../domain/ports/daily-note.repository.port.js';

@Injectable()
export class GetNotesInRangeUseCase {
  constructor(
    @Inject(DAILY_NOTE_REPOSITORY)
    private readonly noteRepo: DailyNoteRepositoryPort,
  ) {}

  execute(startDate: string, endDate: string): Promise<DailyNoteModel[]> {
    return this.noteRepo.findInRange(startDate, endDate);
  }
}
