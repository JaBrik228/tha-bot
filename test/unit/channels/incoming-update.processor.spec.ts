import { IncomingUpdateProcessor } from '@/channels/incoming-update.processor';
import { DeliveryResult, IncomingEvent } from '@/core/domain';
import { FlowEngineService } from '@/core/flow';

const event: IncomingEvent = {
  id: 'event-1',
  type: 'button.callback',
  occurredAt: new Date('2026-04-27T10:00:00.000Z'),
  channel: 'telegram',
  chatId: 'chat-1',
  userId: 'user-1',
  payload: {
    callbackQueryId: 'callback-1',
  },
};

describe('IncomingUpdateProcessor', () => {
  const flowEngine = {
    handle: jest.fn(),
  };
  const adapter = {
    channel: 'telegram' as const,
    normalize: jest.fn(),
    render: jest.fn(),
    deliver: jest.fn(),
    answerCallback: jest.fn(),
  };
  const processor = new IncomingUpdateProcessor(
    flowEngine as unknown as FlowEngineService,
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('acknowledges callbacks and processes normalized events through the flow', async () => {
    adapter.normalize.mockResolvedValue([event]);
    adapter.deliver.mockResolvedValue([sentResult()]);
    flowEngine.handle.mockImplementation(async (_event, deliver) => {
      await deliver({ messages: [{ kind: 'text', text: 'Hello' }] });
    });

    await processor.processUpdate({ update_id: 1 }, adapter, {
      deliveryFailureMessage: 'Delivery failed.',
    });

    expect(adapter.answerCallback).toHaveBeenCalledWith(event);
    expect(flowEngine.handle).toHaveBeenCalledWith(event, expect.any(Function));
    expect(adapter.deliver).toHaveBeenCalledWith(
      { messages: [{ kind: 'text', text: 'Hello' }] },
      expect.objectContaining({
        channel: 'telegram',
        chatId: 'chat-1',
        userId: 'user-1',
        correlationId: 'event-1',
      }),
    );
  });

  it('delivers intercepted responses without entering the regular flow', async () => {
    adapter.normalize.mockResolvedValue([event]);
    adapter.deliver.mockResolvedValue([sentResult()]);

    await processor.processUpdate({ update_id: 1 }, adapter, {
      deliveryFailureMessage: 'Delivery failed.',
      interceptEvent: () => ({
        messages: [{ kind: 'text', text: 'Intercepted' }],
      }),
    });

    expect(flowEngine.handle).not.toHaveBeenCalled();
    expect(adapter.deliver).toHaveBeenCalledWith(
      { messages: [{ kind: 'text', text: 'Intercepted' }] },
      expect.any(Object),
    );
  });

  it('throws when response delivery fails', async () => {
    adapter.normalize.mockResolvedValue([event]);
    adapter.deliver.mockResolvedValue([
      sentResult({
        status: 'failed',
        error: {
          code: 'send_failed',
          message: 'API rejected message',
        },
      }),
    ]);
    flowEngine.handle.mockImplementation(async (_event, deliver) => {
      await deliver({ messages: [{ kind: 'text', text: 'Hello' }] });
    });

    await expect(
      processor.processUpdate({ update_id: 1 }, adapter, {
        deliveryFailureMessage: 'Delivery failed.',
      }),
    ).rejects.toThrow('API rejected message');
  });
});

function sentResult(overrides: Partial<DeliveryResult> = {}): DeliveryResult {
  return {
    channel: 'telegram',
    chatId: 'chat-1',
    status: 'sent',
    messageIds: ['message-1'],
    deliveredAt: new Date('2026-04-27T10:00:01.000Z'),
    ...overrides,
  };
}
