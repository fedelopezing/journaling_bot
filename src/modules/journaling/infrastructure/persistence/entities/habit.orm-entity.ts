import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { HabitModel } from '../../../domain/models/habit.model.js';

@Entity('habits')
export class HabitOrmEntity implements HabitModel {
  @PrimaryGeneratedColumn({ type: 'int' })
  id!: number;

  @Column({ type: 'text', unique: true })
  slug!: string;

  @Column({ type: 'text' })
  label!: string;

  @Column({ name: 'weekly_target', type: 'int' })
  weeklyTarget!: number;

  @Column({ type: 'boolean', default: true })
  active!: boolean;
}
