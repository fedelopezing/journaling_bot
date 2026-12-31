import { EmptyNoteError } from '../../domain/errors/journaling.error.js';
import type { DailyNoteModel } from '../../domain/models/daily-note.model.js';
import { AppendDailyNoteUseCase } from './append-daily-note.use-case.js';

describe('AppendDailyNoteUseCase', () => {
  const noteRepo = {
    append: vi.fn(),
    findByDate: vi.fn(),
    findLatest: vi.fn(),
    findInRange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('trims text and delegates append to DailyNoteRepositoryPort', async () => {
    const saved: DailyNoteModel = {
      logDate: '2027-01-05',
      note: 'Primera\nSegunda',
      createdAt: new Date('2027-01-05T23:00:00.000Z'),
    };
    noteRepo.append.mockResolvedValue(saved);

    const useCase = new AppendDailyNoteUseCase(noteRepo);
    const result = await useCase.execute('2027-01-05', '  Segunda  ');

    expect(noteRepo.append).toHaveBeenCalledWith('2027-01-05', 'Segunda');
    expect(result).toEqual(saved);
  });

  it('throws EmptyNoteError for empty or whitespace-only text', async () => {
    const useCase = new AppendDailyNoteUseCase(noteRepo);

    await expect(useCase.execute('2027-01-05', '   ')).rejects.toBeInstanceOf(
      EmptyNoteError,
    );
    expect(noteRepo.append).not.toHaveBeenCalled();
  });
});
