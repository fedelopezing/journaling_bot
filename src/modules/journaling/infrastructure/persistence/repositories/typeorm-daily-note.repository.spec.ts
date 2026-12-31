import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Between } from 'typeorm';
import { DailyNoteOrmEntity } from '../entities/daily-note.orm-entity.js';
import { TypeOrmDailyNoteRepository } from './typeorm-daily-note.repository.js';

describe('TypeOrmDailyNoteRepository', () => {
  let repository: TypeOrmDailyNoteRepository;
  const ormRepo = {
    query: vi.fn(),
    findOneBy: vi.fn(),
    find: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TypeOrmDailyNoteRepository,
        { provide: getRepositoryToken(DailyNoteOrmEntity), useValue: ormRepo },
      ],
    }).compile();

    repository = module.get(TypeOrmDailyNoteRepository);
  });

  it('upserts a note using atomic ON CONFLICT append (\\n)', async () => {
    const savedNote: DailyNoteOrmEntity = {
      logDate: '2027-01-05',
      note: 'Primera línea\nSegunda línea',
      createdAt: new Date('2027-01-05T23:00:00.000Z'),
    };
    ormRepo.query.mockResolvedValue([savedNote]);

    const result = await repository.append('2027-01-05', 'Segunda línea');

    expect(ormRepo.query).toHaveBeenCalledOnce();
    const [sql, params] = ormRepo.query.mock.calls[0] as [string, unknown[]];
    expect(sql).toContain('INSERT INTO daily_notes (log_date, note)');
    expect(sql).toContain('ON CONFLICT (log_date) DO UPDATE');
    expect(sql).toContain("daily_notes.note || E'\\n' || EXCLUDED.note");
    expect(params).toEqual(['2027-01-05', 'Segunda línea']);
    expect(result).toEqual(savedNote);
  });

  it('returns latest N notes ordered descending by logDate', async () => {
    ormRepo.find.mockResolvedValue([]);

    await repository.findLatest(5);

    expect(ormRepo.find).toHaveBeenCalledWith({
      order: { logDate: 'DESC' },
      take: 5,
    });
  });

  it('returns notes within a date range ordered ascending', async () => {
    ormRepo.find.mockResolvedValue([]);

    await repository.findInRange('2027-01-04', '2027-01-10');

    expect(ormRepo.find).toHaveBeenCalledWith({
      where: {
        logDate: Between('2027-01-04', '2027-01-10'),
      },
      order: { logDate: 'ASC' },
    });
  });
});
