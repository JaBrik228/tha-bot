import { Logger } from '@nestjs/common';

import { MaxAdapter } from '@/channels/max/max.adapter';

describe('MaxAdapter', () => {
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

  it('acknowledges callbacks with the payload required by MAX API', async () => {
    const adapter = new MaxAdapter(
      createConfigService('token'),
      { toIncomingEvents: jest.fn() } as never,
      { render: jest.fn() } as never,
    );
    const answerOnCallback = jest.fn().mockResolvedValue({ success: true });

    Object.defineProperty(adapter, 'bot', {
      value: {
        api: {
          answerOnCallback,
        },
      },
    });

    await adapter.answerCallback({
      id: 'event-1',
      type: 'button.callback',
      occurredAt: new Date('2026-04-26T10:00:00.000Z'),
      channel: 'max',
      chatId: '42',
      userId: '42',
      payload: {
        callbackId: 'callback-1',
      },
    });

    expect(answerOnCallback).toHaveBeenCalledWith('callback-1', {
      notification: 'OK',
    });
  });

  it('does not fail webhook processing when callback acknowledgement fails', async () => {
    const adapter = new MaxAdapter(
      createConfigService('token'),
      { toIncomingEvents: jest.fn() } as never,
      { render: jest.fn() } as never,
    );
    const answerOnCallback = jest
      .fn()
      .mockRejectedValue(
        new Error('Invalid request. `message` or `notification` required'),
      );

    Object.defineProperty(adapter, 'bot', {
      value: {
        api: {
          answerOnCallback,
        },
      },
    });

    await expect(
      adapter.answerCallback({
        id: 'event-1',
        type: 'button.callback',
        occurredAt: new Date('2026-04-26T10:00:00.000Z'),
        channel: 'max',
        chatId: '42',
        userId: '42',
        payload: {
          callbackId: 'callback-1',
        },
      }),
    ).resolves.toBeUndefined();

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
