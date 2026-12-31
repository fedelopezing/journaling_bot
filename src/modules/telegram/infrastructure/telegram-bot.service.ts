import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot, GrammyError, type InlineKeyboard } from 'grammy';
import type { EnvConfig } from '../../../config/env.validation.js';
import { createChatAuthMiddleware } from './middlewares/chat-auth.middleware.js';

export const isMessageNotModifiedError = (error: unknown): boolean =>
  error instanceof GrammyError &&
  error.error_code === 400 &&
  error.description.toLowerCase().includes('message is not modified');

export interface EditMessageOptions {
  parse_mode?: 'HTML';
  reply_markup?: InlineKeyboard;
}

@Injectable()
export class TelegramBotService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramBotService.name);
  private readonly bot: Bot;
  private readonly allowedChatId: string;
  private pollingStarted = false;

  constructor(private readonly configService: ConfigService<EnvConfig, true>) {
    const token = this.configService.get('TELEGRAM_BOT_TOKEN', { infer: true });
    this.allowedChatId = this.configService.get('TELEGRAM_CHAT_ID', {
      infer: true,
    });

    this.bot = new Bot(token);
    this.bot.use(createChatAuthMiddleware(this.allowedChatId));
  }

  getBot(): Bot {
    return this.bot;
  }

  getChatId(): string {
    return this.allowedChatId;
  }

  onModuleInit(): void {
    if (this.pollingStarted) {
      return;
    }
    this.pollingStarted = true;

    void this.bot
      .start({
        onStart: () => {
          this.logger.log('Telegram bot started with Long Polling');
        },
      })
      .catch((error: unknown) => {
        this.pollingStarted = false;
        this.logger.error('Telegram Long Polling stopped with error', error);
      });
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.pollingStarted) {
      return;
    }
    this.pollingStarted = false;
    await this.bot.stop();
    this.logger.log('Telegram bot stopped');
  }

  async editMessageTextSafe(
    messageId: number,
    text: string,
    options?: EditMessageOptions,
  ): Promise<boolean> {
    try {
      await this.bot.api.editMessageText(
        this.allowedChatId,
        messageId,
        text,
        options,
      );
      return true;
    } catch (error) {
      if (isMessageNotModifiedError(error)) {
        this.logger.debug(
          `Skipped edit for message ${messageId}: not modified`,
        );
        return false;
      }
      throw error;
    }
  }
}
