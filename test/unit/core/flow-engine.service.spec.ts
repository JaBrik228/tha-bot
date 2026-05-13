import { ContentProvider } from '@/core/domain/ports';
import {
  ConversationSnapshot,
  IncomingEvent,
  ScenarioHandleResult,
} from '@/core/domain';
import { ConversationService } from '@/core/flow/conversation.service';
import { FlowEngineService } from '@/core/flow/flow-engine.service';
import { IdempotencyService } from '@/core/flow/idempotency.service';
import { ScenarioRegistry } from '@/core/flow/scenario-registry.service';

describe('FlowEngineService', () => {
  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
    buttons: [[{ id: 'menu', label: 'Menu', kind: 'reply' as const, value: 'menu_catalog' }]],
  };

  const contentProvider: jest.Mocked<ContentProvider> = {
    getText: jest.fn(),
    getCarousel: jest.fn(),
    getScreen: jest.fn().mockResolvedValue({
      id: 'main_menu',
      message: mainMenuMessage,
    }),
  };

  const conversationService = {
    loadCurrent: jest.fn<Promise<ConversationSnapshot>, [IncomingEvent]>(),
    saveTransition: jest.fn(),
    resetToIdle: jest.fn(),
  };

  const scenarioRegistry = {
    resolve: jest.fn(),
  };

  const idempotencyService = {
    begin: jest.fn(),
    markProcessed: jest.fn(),
    markFailed: jest.fn(),
  };

  const engine = new FlowEngineService(
    conversationService as unknown as ConversationService,
    scenarioRegistry as unknown as ScenarioRegistry,
    idempotencyService as unknown as IdempotencyService,
    contentProvider,
  );

  beforeEach(() => {
    jest.clearAllMocks();

    conversationService.loadCurrent.mockResolvedValue({
      id: 'conversation-1',
      channel: 'telegram',
      chatId: 'chat-1',
      currentState: 'about',
      stateData: { screenId: 'about' },
    });
    idempotencyService.begin.mockResolvedValue(true);
    contentProvider.getScreen.mockResolvedValue({
      id: 'main_menu',
      message: mainMenuMessage,
    });
  });

  it('delegates /start to a scenario handler and persists its transition', async () => {
    const result: ScenarioHandleResult = {
      response: {
        messages: [mainMenuMessage],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    };

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockResolvedValue(result),
    });

    const response = await engine.handle(createEvent({ text: '/start' }));

    expect(conversationService.saveTransition).toHaveBeenCalledWith(
      'conversation-1',
      result.transition,
    );
    expect(response).toEqual(result.response);
    expect(idempotencyService.markProcessed).toHaveBeenCalled();
  });

  it('delegates CANCEL to a scenario handler and persists its transition', async () => {
    const result: ScenarioHandleResult = {
      response: {
        messages: [mainMenuMessage],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    };

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockResolvedValue(result),
    });

    const response = await engine.handle(createEvent({ text: 'CANCEL' }));

    expect(conversationService.saveTransition).toHaveBeenCalledWith(
      'conversation-1',
      result.transition,
    );
    expect(response).toEqual(result.response);
  });

  it('returns a fallback message without rewriting state for unknown input', async () => {
    scenarioRegistry.resolve.mockResolvedValue(null);

    const response = await engine.handle(createEvent({ text: 'something else' }));

    expect(conversationService.saveTransition).not.toHaveBeenCalled();
    expect(response.messages).toHaveLength(1);
    expect(response.messages[0]).toMatchObject({
      kind: 'text',
      buttons: mainMenuMessage.buttons,
      metadata: {
        fallback: true,
      },
    });
  });

  it('delegates to a scenario handler and persists its transition', async () => {
    const result: ScenarioHandleResult = {
      response: {
        messages: [{ kind: 'text', text: 'About screen' }],
      },
      transition: {
        state: 'about',
        stateData: { screenId: 'about' },
      },
    };

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockResolvedValue(result),
    });

    const response = await engine.handle(createEvent({ text: 'about' }));

    expect(conversationService.saveTransition).toHaveBeenCalledWith(
      'conversation-1',
      result.transition,
    );
    expect(response).toEqual(result.response);
  });

  it('persists transition and marks the update processed before response delivery', async () => {
    const result: ScenarioHandleResult = {
      response: {
        messages: [{ kind: 'text', text: 'Delivered screen' }],
      },
      transition: {
        state: 'delivered',
        stateData: {},
      },
    };
    const deliverResponse = jest.fn().mockResolvedValue(undefined);

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockResolvedValue(result),
    });

    await expect(
      engine.handle(createEvent({ text: 'deliver' }), deliverResponse),
    ).resolves.toEqual(result.response);

    expect(deliverResponse).toHaveBeenCalledWith(result.response);
    const saveCallOrder =
      conversationService.saveTransition.mock.invocationCallOrder[0];
    const markProcessedCallOrder =
      idempotencyService.markProcessed.mock.invocationCallOrder[0];
    const deliveryCallOrder = deliverResponse.mock.invocationCallOrder[0];

    expect(saveCallOrder).toBeDefined();
    expect(markProcessedCallOrder).toBeDefined();
    expect(deliveryCallOrder).toBeDefined();
    expect(
      saveCallOrder as number,
    ).toBeLessThan(markProcessedCallOrder as number);
    expect(
      markProcessedCallOrder as number,
    ).toBeLessThan(deliveryCallOrder as number);
    expect(idempotencyService.markProcessed).toHaveBeenCalled();
  });

  it('keeps a committed transition processed when response delivery fails', async () => {
    const error = new Error('telegram unavailable');
    const result: ScenarioHandleResult = {
      response: {
        messages: [{ kind: 'text', text: 'Undelivered screen' }],
      },
      transition: {
        state: 'undelivered',
        stateData: {},
      },
    };

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockResolvedValue(result),
    });

    await expect(
      engine.handle(createEvent({ text: 'deliver' }), () => Promise.reject(error)),
    ).rejects.toThrow('telegram unavailable');

    expect(conversationService.saveTransition).toHaveBeenCalledWith(
      'conversation-1',
      result.transition,
    );
    expect(idempotencyService.markProcessed).toHaveBeenCalled();
    expect(idempotencyService.markFailed).not.toHaveBeenCalled();
  });

  it('returns an empty duplicate response without touching conversation state', async () => {
    idempotencyService.begin.mockResolvedValue(false);

    const response = await engine.handle(createEvent());

    expect(conversationService.loadCurrent).not.toHaveBeenCalled();
    expect(response).toEqual({
      messages: [],
      metadata: {
        duplicate: true,
      },
    });
  });

  it('marks the update as failed when handler execution throws', async () => {
    const error = new Error('boom');

    scenarioRegistry.resolve.mockResolvedValue({
      canHandle: jest.fn(),
      handle: jest.fn().mockRejectedValue(error),
    });

    await expect(engine.handle(createEvent({ text: 'about' }))).rejects.toThrow(
      'boom',
    );
    expect(idempotencyService.markFailed).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'event-1' }),
      error,
    );
  });
});

function createEvent(
  overrides: Partial<IncomingEvent> = {},
): IncomingEvent {
  return {
    id: 'event-1',
    type: 'message.text',
    occurredAt: new Date('2026-04-24T12:00:00.000Z'),
    channel: 'telegram',
    chatId: 'chat-1',
    userId: 'user-1',
    text: 'hello',
    ...overrides,
  };
}
