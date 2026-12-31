import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppendDailyNoteUseCase } from './application/use-cases/append-daily-note.use-case.js';
import { GetBotStateUseCase } from './application/use-cases/get-bot-state.use-case.js';
import { GetCompletedHabitIdsUseCase } from './application/use-cases/get-completed-habit-ids.use-case.js';
import { GetLatestNotesUseCase } from './application/use-cases/get-latest-notes.use-case.js';
import { GetNotesInRangeUseCase } from './application/use-cases/get-notes-in-range.use-case.js';
import { GetWeeklyDashboardUseCase } from './application/use-cases/get-weekly-dashboard.use-case.js';
import { ListActiveHabitsUseCase } from './application/use-cases/list-active-habits.use-case.js';
import { SetBotStateUseCase } from './application/use-cases/set-bot-state.use-case.js';
import { ToggleHabitUseCase } from './application/use-cases/toggle-habit.use-case.js';
import { BOT_STATE_REPOSITORY } from './domain/ports/bot-state.repository.port.js';
import { DAILY_LOG_REPOSITORY } from './domain/ports/daily-log.repository.port.js';
import { DAILY_NOTE_REPOSITORY } from './domain/ports/daily-note.repository.port.js';
import { HABIT_REPOSITORY } from './domain/ports/habit.repository.port.js';
import { BotStateOrmEntity } from './infrastructure/persistence/entities/bot-state.orm-entity.js';
import { DailyLogOrmEntity } from './infrastructure/persistence/entities/daily-log.orm-entity.js';
import { DailyNoteOrmEntity } from './infrastructure/persistence/entities/daily-note.orm-entity.js';
import { HabitOrmEntity } from './infrastructure/persistence/entities/habit.orm-entity.js';
import { TypeOrmBotStateRepository } from './infrastructure/persistence/repositories/typeorm-bot-state.repository.js';
import { TypeOrmDailyLogRepository } from './infrastructure/persistence/repositories/typeorm-daily-log.repository.js';
import { TypeOrmDailyNoteRepository } from './infrastructure/persistence/repositories/typeorm-daily-note.repository.js';
import { TypeOrmHabitRepository } from './infrastructure/persistence/repositories/typeorm-habit.repository.js';

const USE_CASES = [
  GetBotStateUseCase,
  SetBotStateUseCase,
  ListActiveHabitsUseCase,
  GetCompletedHabitIdsUseCase,
  ToggleHabitUseCase,
  AppendDailyNoteUseCase,
  GetLatestNotesUseCase,
  GetNotesInRangeUseCase,
  GetWeeklyDashboardUseCase,
];

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BotStateOrmEntity,
      HabitOrmEntity,
      DailyLogOrmEntity,
      DailyNoteOrmEntity,
    ]),
  ],
  providers: [
    { provide: BOT_STATE_REPOSITORY, useClass: TypeOrmBotStateRepository },
    { provide: HABIT_REPOSITORY, useClass: TypeOrmHabitRepository },
    { provide: DAILY_LOG_REPOSITORY, useClass: TypeOrmDailyLogRepository },
    { provide: DAILY_NOTE_REPOSITORY, useClass: TypeOrmDailyNoteRepository },
    ...USE_CASES,
  ],
  exports: [...USE_CASES],
})
export class JournalingModule {}
