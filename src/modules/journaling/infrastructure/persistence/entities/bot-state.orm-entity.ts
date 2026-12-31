import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import type { BotStateModel } from '../../../domain/models/bot-state.model.js';

@Entity('bot_state')
export class BotStateOrmEntity implements BotStateModel {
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
