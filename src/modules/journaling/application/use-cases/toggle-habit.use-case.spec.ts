import { HabitNotFoundError } from '../../domain/errors/journaling.error.js';
import { ToggleHabitUseCase } from './toggle-habit.use-case.js';

const trabajo = {
  id: 1,
  slug: 'trabajo',
  label: 'Trabajo',
  weeklyTarget: 5,
  active: true,
};

describe('ToggleHabitUseCase', () => {
  const habitRepo = {
    findActive: vi.fn(),
    findActiveBySlug: vi.fn(),
  };
  const dailyLogRepo = {
    findCompletedByDate: vi.fn(),
    findCompletedInRange: vi.fn(),
    findByDateAndHabit: vi.fn(),
    upsertCompleted: vi.fn(),
    updateCompleted: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('throws HabitNotFoundError when slug does not match an active habit', async () => {
    habitRepo.findActiveBySlug.mockResolvedValue(null);

    const useCase = new ToggleHabitUseCase(habitRepo, dailyLogRepo);
    await expect(
      useCase.execute('2027-01-05', 'unknown'),
    ).rejects.toBeInstanceOf(HabitNotFoundError);
  });

  it('upserts completed=true when no log exists yet', async () => {
    habitRepo.findActiveBySlug.mockResolvedValue(trabajo);
    dailyLogRepo.findByDateAndHabit.mockResolvedValue(null);

    const useCase = new ToggleHabitUseCase(habitRepo, dailyLogRepo);
    const result = await useCase.execute('2027-01-05', 'trabajo');

    expect(dailyLogRepo.upsertCompleted).toHaveBeenCalledWith('2027-01-05', 1);
    expect(result).toEqual({ habit: trabajo, completed: true });
  });

  it('flips completed when a log already exists', async () => {
    habitRepo.findActiveBySlug.mockResolvedValue(trabajo);
    dailyLogRepo.findByDateAndHabit.mockResolvedValue({
      id: 42,
      logDate: '2027-01-05',
      habitId: 1,
      completed: true,
    });

    const useCase = new ToggleHabitUseCase(habitRepo, dailyLogRepo);
    const result = await useCase.execute('2027-01-05', 'trabajo');

    expect(dailyLogRepo.updateCompleted).toHaveBeenCalledWith(42, false);
    expect(result).toEqual({ habit: trabajo, completed: false });
  });
});
