import {
  ContentProvider,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';
import { LeadsService, PromoLeadFactory } from '@/core/leads';
import {
  PROMO_ACTIONS,
  PROMO_STATES,
  PromoHandler,
} from '@/core/scenarios/promo.handler';

describe('PromoHandler', () => {
  const scenarioTexts: Record<string, string> = {
    'promo.prompt': 'Enter your promo code.',
    'promo.validation.empty': 'Promo code must not be empty.',
    'promo.success': 'Promo code received. We will apply it if valid.',
    'promo.cancel.label': 'Cancel',
  };

  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
    buttons: [
      [
        {
          id: 'main.promo',
          label: 'Promo',
          kind: 'callback' as const,
          value: PROMO_ACTIONS.start,
        },
      ],
    ],
  };

  const contentProvider: jest.Mocked<ContentProvider> = {
    getText: jest.fn(({ key }) => {
      const text = scenarioTexts[key];

      if (text) {
        return Promise.resolve(text);
      }

      return Promise.reject(new Error(`Unexpected text key "${key}"`));
    }),
    getScreen: jest.fn((screenId: string) => {
      if (screenId === 'main_menu') {
        return Promise.resolve({ id: screenId, message: mainMenuMessage });
      }

      return Promise.reject(new Error(`Unexpected screen "${screenId}"`));
    }),
  };

  const leadsService: jest.Mocked<Pick<LeadsService, 'createLead' | 'findLeadByExternalUser'>> = {
    createLead: jest.fn(),
    findLeadByExternalUser: jest.fn(),
  };

  const handler = new PromoHandler(
    contentProvider,
    leadsService as unknown as LeadsService,
    new PromoLeadFactory(),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    leadsService.createLead.mockResolvedValue({
      id: 'lead-1',
      type: 'promo',
      channel: 'telegram',
      externalUserId: 'user-1',
      createdAt: new Date('2026-04-24T12:00:00.000Z'),
      updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    });
  });

  it('START_PROMO asks for promo code', async () => {
    const event = createActionEvent(PROMO_ACTIONS.start);

    expect(handler.canHandle(event, baseContext())).toBe(true);

    await expect(handler.handle(event, baseContext())).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Enter your promo code.',
            buttons: [[{ label: 'Cancel' }]],
          },
        ],
      },
      transition: {
        state: PROMO_STATES.awaitCode,
        stateData: {},
      },
    });
  });

  it('text in await_code creates a promo lead, shows success, and resets idle', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '  spring-2026-super-long-code-for-test  ' }),
        baseContext({ currentState: PROMO_STATES.awaitCode }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Promo code received. We will apply it if valid.',
            buttons: mainMenuMessage.buttons,
          },
        ],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    });

    expect(leadsService.createLead).toHaveBeenCalledWith({
      type: 'promo',
      channel: 'telegram',
      externalUserId: 'user-1',
      idempotencyKey: 'telegram:chat-1:corr-1:promo',
      payload: {
        promoCode: 'SPRING-2026-SUPER-LONG-CODE-FOR-',
        originalPromoCode: 'spring-2026-super-long-code-for-test',
      },
      metadata: {
        scenario: 'promo',
        chatId: 'chat-1',
        correlationId: 'corr-1',
        createdAt: '2026-04-24T12:00:00.000Z',
      },
    });
  });

  it('empty promo code keeps await_code', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '   ' }),
        baseContext({ currentState: PROMO_STATES.awaitCode }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Promo code must not be empty.',
            buttons: [[{ label: 'Cancel' }]],
          },
        ],
      },
      transition: {
        state: PROMO_STATES.awaitCode,
        stateData: {},
      },
    });

    expect(leadsService.createLead).not.toHaveBeenCalled();
  });

  it.each([PROMO_STATES.awaitCode, PROMO_STATES.completed])(
    'cancel from %s resets to idle and shows main menu',
    async (state) => {
      await expect(
        handler.handle(
          createEvent({ text: 'cancel', command: 'cancel' }),
          baseContext({ currentState: state }),
        ),
      ).resolves.toEqual({
        response: {
          messages: [mainMenuMessage],
        },
        transition: {
          state: 'idle',
          stateData: {},
        },
      });
    },
  );
});

function baseContext(
  overrides: Partial<ScenarioContext> = {},
): ScenarioContext {
  return {
    channel: 'telegram',
    chatId: 'chat-1',
    userId: 'user-1',
    correlationId: 'corr-1',
    now: new Date('2026-04-24T12:00:00.000Z'),
    currentState: 'idle',
    state: {},
    ...overrides,
  };
}

function createActionEvent(action: string): IncomingEvent {
  return createEvent({
    type: 'button.callback',
    payload: { action },
  });
}

function createEvent(overrides: Partial<IncomingEvent> = {}): IncomingEvent {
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
