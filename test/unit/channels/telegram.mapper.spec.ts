import type { Update } from 'grammy/types';

import { TelegramMapper } from '@/channels/telegram/telegram.mapper';

describe('TelegramMapper', () => {
  const mapper = new TelegramMapper();

  it('maps Telegram username from message authors', () => {
    const [event] = mapper.toIncomingEvents({
      update_id: 1000,
      message: {
        message_id: 10,
        date: 1_700_000_000,
        chat: {
          id: 42,
          type: 'private',
        },
        from: {
          id: 42,
          is_bot: false,
          first_name: 'User',
          username: 'telegram_user',
        },
        text: '/start',
      },
    } as Update);

    expect(event).toMatchObject({
      channel: 'telegram',
      chatId: '42',
      userId: '42',
      username: 'telegram_user',
    });
  });
});
