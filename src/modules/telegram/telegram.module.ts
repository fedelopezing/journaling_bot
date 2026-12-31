import { Module } from '@nestjs/common';
import { JournalingModule } from '../journaling/journaling.module.js';
import { TelegramBotService } from './infrastructure/telegram-bot.service.js';

@Module({
  imports: [JournalingModule],
  providers: [TelegramBotService],
  exports: [TelegramBotService],
})
export class TelegramModule {}
