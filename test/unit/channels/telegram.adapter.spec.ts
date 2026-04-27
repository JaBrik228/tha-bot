import { Logger } from '@nestjs/common';

import { TelegramAdapter } from '@/channels/telegram/telegram.adapter';

describe('TelegramAdapter', () => {
  let loggerWarnSpy: jest.SpyInstance;

  beforeAll(() => {
    loggerWarnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
  });

  afterAll(() => {
    loggerWarnSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not fail webhook processing when callback acknowledgement expires', async () => {
    const adapter = new TelegramAdapter(
      createConfigService('token'),
      { toIncomingEvents: jest.fn() } as never,
      { render: jest.fn() } as never,
    );
    const answerCallbackQuery = jest
      .fn()
      .mockRejectedValue(
        new Error('query is too old and response timeout expired'),
      );

    Object.defineProperty(adapter, 'bot', {
      value: {
        api: {
          answerCallbackQuery,
        },
      },
    });

    await expect(
      adapter.answerCallback({
        id: 'event-1',
        type: 'button.callback',
        occurredAt: new Date('2026-04-26T10:00:00.000Z'),
        channel: 'telegram',
        chatId: '42',
        userId: '42',
        payload: {
          callbackQueryId: 'callback-1',
        },
      }),
    ).resolves.toBeUndefined();

    expect(answerCallbackQuery).toHaveBeenCalledWith('callback-1');
    expect(loggerWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('callback-1'),
    );
  });
});

function createConfigService(token: string) {
  return {
    get: jest.fn().mockReturnValue(token),
  } as never;
}
