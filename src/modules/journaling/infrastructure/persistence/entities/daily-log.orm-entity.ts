import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import type { DailyLogModel } from '../../../domain/models/daily-log.model.js';
import { HabitOrmEntity } from './habit.orm-entity.js';

@Entity('daily_logs')
@Unique('uq_daily_logs_date_habit', ['logDate', 'habitId'])
export class DailyLogOrmEntity implements DailyLogModel {
  @PrimaryGeneratedColumn({ type: 'int' })
  id!: number;

  @Column({ name: 'log_date', type: 'date' })
  logDate!: string;

  @Index('idx_daily_logs_habit_id')
  @Column({ name: 'habit_id', type: 'int' })
  habitId!: number;

  @ManyToOne(() => HabitOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'habit_id' })
  habit?: Relation<HabitOrmEntity>;

  @Column({ type: 'boolean', default: true })
  completed!: boolean;
}
