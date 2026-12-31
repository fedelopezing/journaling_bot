import { InlineKeyboard } from 'grammy';
import type { HabitModel } from '../../../journaling/domain/models/habit.model.js';
import { InvalidCallbackDataError } from '../../domain/errors/invalid-callback-data.error.js';

export const MAX_CALLBACK_DATA_BYTES = 64;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ParsedCallbackData =
  | { kind: 'toggle'; date: string; slug: string }
  | { kind: 'note'; date: string };

const assertValidCallbackLength = (data: string): string => {
  const byteLength = Buffer.byteLength(data, 'utf8');
  if (byteLength > MAX_CALLBACK_DATA_BYTES) {
    throw new InvalidCallbackDataError(
      `callback_data exceeds ${MAX_CALLBACK_DATA_BYTES} bytes (${byteLength} bytes): "${data}"`,
    );
  }
  return data;
};

const assertIsoDate = (date: string): string => {
  if (!ISO_DATE_PATTERN.test(date)) {
    throw new InvalidCallbackDataError(
      `Invalid ISO date in callback_data: "${date}"`,
    );
  }
  return date;
};

export const buildToggleCallbackData = (date: string, slug: string): string => {
  assertIsoDate(date);
  const trimmedSlug = slug.trim();
  if (!trimmedSlug || trimmedSlug.includes(':')) {
    throw new InvalidCallbackDataError(
      `Invalid habit slug in callback_data: "${slug}"`,
    );
  }
  return assertValidCallbackLength(`t:${date}:${trimmedSlug}`);
};

export const buildNoteCallbackData = (date: string): string => {
  assertIsoDate(date);
  return assertValidCallbackLength(`n:${date}`);
};

export const parseCallbackData = (data: string): ParsedCallbackData => {
  assertValidCallbackLength(data);
  const parts = data.split(':');

  if (parts[0] === 't' && parts.length === 3) {
    const [, date, slug] = parts;
    assertIsoDate(date);
    if (!slug) {
      throw new InvalidCallbackDataError(
        `Missing habit slug in callback_data: "${data}"`,
      );
    }
    return { kind: 'toggle', date, slug };
  }

  if (parts[0] === 'n' && parts.length === 2) {
    const [, date] = parts;
    assertIsoDate(date);
    return { kind: 'note', date };
  }

  throw new InvalidCallbackDataError(`Unsupported callback_data: "${data}"`);
};

export const buildCheckinKeyboard = (
  date: string,
  habits: readonly Pick<HabitModel, 'id' | 'slug' | 'label'>[],
  completedHabitIds: ReadonlySet<number>,
): InlineKeyboard => {
  const keyboard = new InlineKeyboard();

  for (const habit of habits) {
    const done = completedHabitIds.has(habit.id);
    const label = `${done ? '✅' : '⬜'} ${habit.label}`;
    keyboard.text(label, buildToggleCallbackData(date, habit.slug)).row();
  }

  keyboard.text('📝 Anotar 1 línea', buildNoteCallbackData(date));

  return keyboard;
};
