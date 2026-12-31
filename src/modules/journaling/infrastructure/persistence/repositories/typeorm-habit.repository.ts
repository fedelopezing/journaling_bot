import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { HabitModel } from '../../../domain/models/habit.model.js';
import type { HabitRepositoryPort } from '../../../domain/ports/habit.repository.port.js';
import { HabitOrmEntity } from '../entities/habit.orm-entity.js';

@Injectable()
export class TypeOrmHabitRepository implements HabitRepositoryPort {
  constructor(
    @InjectRepository(HabitOrmEntity)
    private readonly repo: Repository<HabitOrmEntity>,
  ) {}

  findActive(): Promise<HabitModel[]> {
    return this.repo.find({
      where: { active: true },
      order: { id: 'ASC' },
    });
  }

  findActiveBySlug(slug: string): Promise<HabitModel | null> {
    return this.repo.findOneBy({ slug, active: true });
  }
}
