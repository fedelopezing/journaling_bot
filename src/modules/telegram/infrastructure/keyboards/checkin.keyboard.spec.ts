import { InvalidCallbackDataError } from '../../domain/errors/invalid-callback-data.error.js';
import {
  buildCheckinKeyboard,
  buildNoteCallbackData,
  buildToggleCallbackData,
  MAX_CALLBACK_DATA_BYTES,
  parseCallbackData,
} from './checkin.keyboard.js';

describe('checkin.keyboard', () => {
  it('builds compact toggle and note callback_data within 64 bytes', () => {
    const toggle = buildToggleCallbackData('2027-01-05', 'trabajo');
    const note = buildNoteCallbackData('2027-01-05');

    expect(toggle).toBe('t:2027-01-05:trabajo');
    expect(note).toBe('n:2027-01-05');
    expect(Buffer.byteLength(toggle, 'utf8')).toBeLessThanOrEqual(
      MAX_CALLBACK_DATA_BYTES,
    );
    expect(Buffer.byteLength(note, 'utf8')).toBeLessThanOrEqual(
      MAX_CALLBACK_DATA_BYTES,
    );
  });

  it('rejects callback_data exceeding 64 UTF-8 bytes', () => {
    const longSlug = 'a'.repeat(60);
    expect(() => buildToggleCallbackData('2027-01-05', longSlug)).toThrowError(
      InvalidCallbackDataError,
    );
  });

  it('rejects invalid ISO dates and slugs containing colons', () => {
    expect(() => buildToggleCallbackData('05/01/2027', 'trabajo')).toThrowError(
      InvalidCallbackDataError,
    );
    expect(() => buildToggleCallbackData('2027-01-05', 'a:b')).toThrowError(
      InvalidCallbackDataError,
    );
    expect(() => buildNoteCallbackData('2027-1-5')).toThrowError(
      InvalidCallbackDataError,
    );
  });

  it('parses valid toggle and note callback_data into discriminated union', () => {
    expect(parseCallbackData('t:2027-01-05:entreno')).toEqual({
      kind: 'toggle',
      date: '2027-01-05',
      slug: 'entreno',
    });
    expect(parseCallbackData('n:2027-01-05')).toEqual({
      kind: 'note',
      date: '2027-01-05',
    });
    expect(() => parseCallbackData('x:2027-01-05')).toThrowError(
      InvalidCallbackDataError,
    );
  });

  it('builds InlineKeyboard with completion state icons and note button', () => {
    const keyboard = buildCheckinKeyboard(
      '2027-01-05',
      [
        { id: 1, slug: 'trabajo', label: 'Trabajo' },
        { id: 2, slug: 'entreno', label: 'Entreno' },
        { id: 3, slug: 'ingles', label: 'Inglés' },
      ],
      new Set([1, 3]),
    );

    const rows = keyboard.inline_keyboard;
    expect(rows).toHaveLength(4);
    expect(rows[0][0]).toMatchObject({
      text: '✅ Trabajo',
      callback_data: 't:2027-01-05:trabajo',
    });
    expect(rows[1][0]).toMatchObject({
      text: '⬜ Entreno',
      callback_data: 't:2027-01-05:entreno',
    });
    expect(rows[2][0]).toMatchObject({
      text: '✅ Inglés',
      callback_data: 't:2027-01-05:ingles',
    });
    expect(rows[3][0]).toMatchObject({
      text: '📝 Anotar 1 línea',
      callback_data: 'n:2027-01-05',
    });
  });
});
