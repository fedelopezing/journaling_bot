import { Inject, Injectable } from '@nestjs/common';
import type { HabitModel } from '../../domain/models/habit.model.js';
import {
  HABIT_REPOSITORY,
  type HabitRepositoryPort,
} from '../../domain/ports/habit.repository.port.js';

@Injectable()
export class ListActiveHabitsUseCase {
  constructor(
    @Inject(HABIT_REPOSITORY)
    private readonly habitRepo: HabitRepositoryPort,
  ) {}

  execute(): Promise<HabitModel[]> {
    return this.habitRepo.findActive();
  }
}
