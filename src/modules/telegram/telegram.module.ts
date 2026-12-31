import { Module } from '@nestjs/common';
import { JournalingModule } from '../journaling/journaling.module.js';
import { CallbacksHandler } from './infrastructure/handlers/callbacks.handler.js';
import { CommandsHandler } from './infrastructure/handlers/commands.handler.js';
import { MessagesHandler } from './infrastructure/handlers/messages.handler.js';
import { TelegramBotService } from './infrastructure/telegram-bot.service.js';

@Module({
  imports: [JournalingModule],
  providers: [
    TelegramBotService,
    CommandsHandler,
    CallbacksHandler,
    MessagesHandler,
  ],
  exports: [TelegramBotService, CommandsHandler],
})
export class TelegramModule {}
