import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import type { DailyNoteModel } from '../../../domain/models/daily-note.model.js';

@Entity('daily_notes')
export class DailyNoteOrmEntity implements DailyNoteModel {
  @PrimaryColumn({ name: 'log_date', type: 'date' })
  logDate!: string;

  @Column({ type: 'text' })
  note!: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  createdAt!: Date;
}
