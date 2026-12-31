import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('habits')
export class Habit {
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
