import { Module } from '@nestjs/common';
import { JournalingModule } from '../journaling/journaling.module.js';
import { TelegramModule } from '../telegram/telegram.module.js';
import { JournalingCron } from './infrastructure/journaling.cron.js';

@Module({
  imports: [JournalingModule, TelegramModule],
  providers: [JournalingCron],
})
export class SchedulerModule {}
