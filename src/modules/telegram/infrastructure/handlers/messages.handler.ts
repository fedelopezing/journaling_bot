import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { Context } from 'grammy';
import {
  formatDayMonth,
  todayStr,
} from '../../../../shared/time/asuncion-clock.js';
import { AppendDailyNoteUseCase } from '../../../journaling/application/use-cases/append-daily-note.use-case.js';
import { EmptyNoteError } from '../../../journaling/domain/errors/journaling.error.js';
import { TelegramBotService } from '../telegram-bot.service.js';

const NOTE_PROMPT_DATE_PATTERN = /Nota del (\d{4}-\d{2}-\d{2})/;

export const extractNoteDateFromReply = (
  replyText: string | undefined,
): string | null => {
  if (!replyText) {
    return null;
  }
  const match = NOTE_PROMPT_DATE_PATTERN.exec(replyText);
  return match?.[1] ?? null;
};

@Injectable()
export class MessagesHandler implements OnModuleInit {
  constructor(
    private readonly telegramBot: TelegramBotService,
    private readonly appendDailyNote: AppendDailyNoteUseCase,
  ) {}

  onModuleInit(): void {
    const bot = this.telegramBot.getBot();
    bot.on('message:text', (ctx) => this.handleTextMessage(ctx));
  }

  async handleTextMessage(ctx: Context): Promise<void> {
    const text = ctx.message?.text;
    if (!text || text.startsWith('/')) {
      return;
    }

    const replyText = ctx.message?.reply_to_message?.text;
    const targetDate = extractNoteDateFromReply(replyText) ?? todayStr();

    try {
      await this.appendDailyNote.execute(targetDate, text);
    } catch (error) {
      if (error instanceof EmptyNoteError) {
        return;
      }
      throw error;
    }

    await ctx.reply(
      `✍️ Guardado en ${formatDayMonth(targetDate)} (${targetDate})`,
    );
  }
}
