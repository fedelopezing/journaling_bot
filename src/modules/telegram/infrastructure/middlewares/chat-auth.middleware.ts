import type { Context, MiddlewareFn } from 'grammy';

export const createChatAuthMiddleware =
  (allowedChatId: string): MiddlewareFn<Context> =>
  async (ctx, next): Promise<void> => {
    if (String(ctx.chat?.id) !== allowedChatId) {
      return;
    }
    await next();
  };
