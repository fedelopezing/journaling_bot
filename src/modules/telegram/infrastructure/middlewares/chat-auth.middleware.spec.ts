import type { Context } from 'grammy';
import { createChatAuthMiddleware } from './chat-auth.middleware.js';

describe('createChatAuthMiddleware', () => {
  it('allows updates matching TELEGRAM_CHAT_ID', async () => {
    const middleware = createChatAuthMiddleware('123456789');
    const next = vi.fn().mockResolvedValue(undefined);
    const ctx = { chat: { id: 123456789 } } as unknown as Context;

    await middleware(ctx, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('silently drops updates from unauthorized chats', async () => {
    const middleware = createChatAuthMiddleware('123456789');
    const next = vi.fn().mockResolvedValue(undefined);
    const ctx = { chat: { id: 999999999 } } as unknown as Context;

    await middleware(ctx, next);

    expect(next).not.toHaveBeenCalled();
  });

  it('silently drops updates without chat context', async () => {
    const middleware = createChatAuthMiddleware('123456789');
    const next = vi.fn().mockResolvedValue(undefined);
    const ctx = {} as unknown as Context;

    await middleware(ctx, next);

    expect(next).not.toHaveBeenCalled();
  });
});
