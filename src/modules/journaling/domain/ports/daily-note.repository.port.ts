import type { DailyNoteModel } from '../models/daily-note.model.js';

export const DAILY_NOTE_REPOSITORY = Symbol('DAILY_NOTE_REPOSITORY');

export interface DailyNoteRepositoryPort {
  append(logDate: string, text: string): Promise<DailyNoteModel>;
  findByDate(logDate: string): Promise<DailyNoteModel | null>;
  findLatest(limit: number): Promise<DailyNoteModel[]>;
  findInRange(startDate: string, endDate: string): Promise<DailyNoteModel[]>;
}
