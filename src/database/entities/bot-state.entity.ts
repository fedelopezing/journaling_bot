import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('bot_state')
export class BotState {
  @PrimaryColumn({ type: 'text' })
  key!: string;

  @Column({ type: 'text' })
  value!: string;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  updatedAt!: Date;
}
