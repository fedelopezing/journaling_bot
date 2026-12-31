import { Test, type TestingModule } from '@nestjs/testing';
import { BOT_STATE_REPOSITORY } from '../../domain/ports/bot-state.repository.port.js';
import { DAILY_LOG_REPOSITORY } from '../../domain/ports/daily-log.repository.port.js';
import { HABIT_REPOSITORY } from '../../domain/ports/habit.repository.port.js';
import { GetWeeklyDashboardUseCase } from './get-weekly-dashboard.use-case.js';

const baseHabits = [
  { id: 1, slug: 'trabajo', label: 'Trabajo', weeklyTarget: 5, active: true },
  { id: 2, slug: 'entreno', label: 'Entreno', weeklyTarget: 5, active: true },
  { id: 3, slug: 'ingles', label: 'Inglés', weeklyTarget: 5, active: true },
];

describe('GetWeeklyDashboardUseCase', () => {
  let useCase: GetWeeklyDashboardUseCase;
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
  const stateRepo = {
    get: vi.fn(),
    set: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GetWeeklyDashboardUseCase,
        { provide: HABIT_REPOSITORY, useValue: habitRepo },
        { provide: DAILY_LOG_REPOSITORY, useValue: dailyLogRepo },
        { provide: BOT_STATE_REPOSITORY, useValue: stateRepo },
      ],
    }).compile();

    useCase = module.get(GetWeeklyDashboardUseCase);
  });

  it('loads habits, logs for the week bounds, and current week from ports', async () => {
    habitRepo.findActive.mockResolvedValue(baseHabits);
    dailyLogRepo.findCompletedInRange.mockResolvedValue([
      { id: 1, logDate: '2027-01-05', habitId: 1, completed: true },
    ]);
    stateRepo.get.mockResolvedValue('3');

    const html = await useCase.renderHtml('2027-01-05');

    expect(dailyLogRepo.findCompletedInRange).toHaveBeenCalledWith(
      '2027-01-04',
      '2027-01-10',
    );
    expect(stateRepo.get).toHaveBeenCalledWith('current_week');
    expect(html).toContain('Semana 3/12 (04/01 - 10/01)');
    expect(html).toContain('7% (1/15)');
  });

  it('defaults to week 1 when current_week is missing', async () => {
    habitRepo.findActive.mockResolvedValue(baseHabits);
    dailyLogRepo.findCompletedInRange.mockResolvedValue([]);
    stateRepo.get.mockResolvedValue(null);

    const dashboard = await useCase.execute('2027-01-05');

    expect(dashboard.weekNumber).toBe(1);
    expect(dashboard.percentage).toBe(0);
  });
});
