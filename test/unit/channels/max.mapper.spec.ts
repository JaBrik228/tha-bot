import type { Update } from '@maxhub/max-bot-api/types';

import { MaxMapper } from '@/channels/max/max.mapper';

describe('MaxMapper', () => {
  const mapper = new MaxMapper();

  it('maps MAX text commands to IncomingEvent without scenario knowledge', () => {
    const [event] = mapper.toIncomingEvents({
      update_type: 'message_created',
      timestamp: 1_700_000_000_000,
      message: {
        sender: {
          user_id: 42,
          name: 'User',
          username: null,
          is_bot: false,
          last_activity_time: 1_700_000_000_000,
        },
        recipient: {
          chat_id: 100,
          chat_type: 'chat',
        },
        timestamp: 1_700_000_000_000,
        body: {
          mid: 'mid-1',
          seq: 1,
          text: '/start promo',
          attachments: null,
        },
      },
    } as Update);

    expect(event).toMatchObject({
      type: 'message.command',
      channel: 'max',
      chatId: '100',
      userId: '42',
      username: undefined,
      text: '/start promo',
      command: 'start',
      payload: {
        targetKind: 'chat',
        targetId: '100',
        messageId: 'mid-1',
        args: 'promo',
      },
    });
  });

  it('maps MAX username when the platform sends one', () => {
    const [event] = mapper.toIncomingEvents({
      update_type: 'message_created',
      timestamp: 1_700_000_000_000,
      message: {
        sender: {
          user_id: 42,
          name: 'User',
          username: 'max_user',
          is_bot: false,
          last_activity_time: 1_700_000_000_000,
        },
        recipient: {
          chat_id: 100,
          chat_type: 'chat',
        },
        timestamp: 1_700_000_000_000,
        body: {
          mid: 'mid-2',
          seq: 2,
          text: 'hello',
          attachments: null,
        },
      },
    } as Update);

    expect(event).toMatchObject({
      channel: 'max',
      userId: '42',
      username: 'max_user',
    });
  });

  it('maps MAX callbacks to button callback events', () => {
    const [event] = mapper.toIncomingEvents({
      update_type: 'message_callback',
      timestamp: 1_700_000_000_000,
      callback: {
        timestamp: 1_700_000_000_000,
        callback_id: 'callback-1',
        payload: 'OPEN_MENU',
        user: {
          user_id: 42,
          name: 'User',
          username: null,
          is_bot: false,
          last_activity_time: 1_700_000_000_000,
        },
      },
      message: {
        sender: null,
        recipient: {
          chat_id: 100,
          chat_type: 'chat',
        },
        timestamp: 1_700_000_000_000,
        body: {
          mid: 'mid-1',
          seq: 1,
          text: null,
          attachments: null,
        },
      },
    } as Update);

    expect(event).toMatchObject({
      type: 'button.callback',
      channel: 'max',
      chatId: '100',
      userId: '42',
      text: 'OPEN_MENU',
      payload: {
        action: 'OPEN_MENU',
        callbackId: 'callback-1',
        messageId: 'mid-1',
      },
    });
  });
});
