import { DomainError } from '../../../../shared/errors/domain.error.js';

export class HabitNotFoundError extends DomainError {
  readonly code = 'HABIT_NOT_FOUND';

  constructor(slug: string) {
    super(`Active habit not found for slug "${slug}"`);
  }
}

export class EmptyNoteError extends DomainError {
  readonly code = 'EMPTY_NOTE';

  constructor() {
    super('Note text cannot be empty');
  }
}

export class InvalidWeekNumberError extends DomainError {
  readonly code = 'INVALID_WEEK_NUMBER';

  constructor(week: number) {
    super(`Invalid week number: ${week}`);
  }
}

export class NotePersistenceError extends DomainError {
  readonly code = 'NOTE_PERSISTENCE_ERROR';

  constructor(logDate: string) {
    super(`Failed to upsert note for date ${logDate}`);
  }
}
