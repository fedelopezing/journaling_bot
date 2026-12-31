import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('daily_notes')
export class DailyNote {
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
