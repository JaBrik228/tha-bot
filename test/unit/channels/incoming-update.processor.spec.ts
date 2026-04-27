import {
  CallbackAcknowledgingAdapter,
  IncomingUpdateProcessor,
} from '@/channels/incoming-update.processor';
import {
  BotResponse,
  DeliveryResult,
  IncomingEvent,
} from '@/core/domain';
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
  const handleMock: jest.MockedFunction<FlowEngineService['handle']> = jest.fn();
  const flowEngine: Pick<FlowEngineService, 'handle'> = {
    handle: handleMock,
  };
  const adapter: jest.Mocked<
    CallbackAcknowledgingAdapter<{ update_id: number }>
  > = {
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
    handleMock.mockImplementation(
      async (_event, deliverResponse = (): Promise<void> => Promise.resolve()) => {
      const response: BotResponse = {
        messages: [{ kind: 'text', text: 'Hello' }],
      };

      await deliverResponse(response);

      return response;
      },
    );

    await processor.processUpdate({ update_id: 1 }, adapter, {
      deliveryFailureMessage: 'Delivery failed.',
    });

    expect(adapter.answerCallback.mock.calls).toEqual([[event]]);
    expect(handleMock.mock.calls).toHaveLength(1);
    expect(handleMock.mock.calls[0]?.[0]).toBe(event);
    expect(adapter.deliver.mock.calls).toHaveLength(1);
    expect(adapter.deliver.mock.calls[0]?.[0]).toEqual({
      messages: [{ kind: 'text', text: 'Hello' }],
    });
    expect(adapter.deliver.mock.calls[0]?.[1]).toMatchObject({
      channel: 'telegram',
      chatId: 'chat-1',
      userId: 'user-1',
      correlationId: 'event-1',
    });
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

    expect(handleMock.mock.calls).toHaveLength(0);
    expect(adapter.deliver.mock.calls).toHaveLength(1);
    expect(adapter.deliver.mock.calls[0]?.[0]).toEqual({
      messages: [{ kind: 'text', text: 'Intercepted' }],
    });
    expect(adapter.deliver.mock.calls[0]?.[1]).toEqual(expect.any(Object));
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
    handleMock.mockImplementation(
      async (_event, deliverResponse = (): Promise<void> => Promise.resolve()) => {
        const response: BotResponse = {
          messages: [{ kind: 'text', text: 'Hello' }],
        };

        await deliverResponse(response);

        return response;
      },
    );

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
