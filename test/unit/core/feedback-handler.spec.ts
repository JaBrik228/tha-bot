import {
  ContentProvider,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';
import { FeedbackLeadFactory, LeadsService } from '@/core/leads';
import {
  FEEDBACK_ACTIONS,
  FEEDBACK_STATES,
  FeedbackHandler,
} from '@/core/scenarios/feedback.handler';

describe('FeedbackHandler', () => {
  const scenarioTexts: Record<string, string> = {
    'feedback.prompt':
      'Напишите Ваши предложения или замечания я с радостью их передам руководству 😉',
    'feedback.validation.empty':
      'Напишите Ваши предложения или замечания я с радостью их передам руководству 😉',
    'feedback.success':
      'Спасибо за Вашу обратную связь, команда The Hook Area уже ознакомливается с ней 🤙',
    'feedback.cancel.label': 'Отмена',
  };

  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
    buttons: [
      [
        {
          id: 'main.feedback',
          label: '📝 Обратная связь',
          kind: 'callback' as const,
          value: FEEDBACK_ACTIONS.start,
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

  const handler = new FeedbackHandler(
    contentProvider,
    leadsService as unknown as LeadsService,
    new FeedbackLeadFactory(),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    leadsService.createLead.mockResolvedValue({
      id: 'lead-1',
      type: 'feedback',
      channel: 'telegram',
      externalUserId: 'user-1',
      createdAt: new Date('2026-04-24T12:00:00.000Z'),
      updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    });
  });

  it('START_FEEDBACK asks for feedback text', async () => {
    const event = createActionEvent(FEEDBACK_ACTIONS.start);

    expect(handler.canHandle(event, baseContext())).toBe(true);

    await expect(handler.handle(event, baseContext())).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Напишите Ваши предложения или замечания я с радостью их передам руководству 😉',
            buttons: [[{ label: 'Отмена' }]],
          },
        ],
      },
      transition: {
        state: FEEDBACK_STATES.awaitText,
        stateData: {},
      },
    });
  });

  it('text in await_text creates a feedback lead, shows success, and resets idle', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '  Great service and music.  ' }),
        baseContext({ currentState: FEEDBACK_STATES.awaitText }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Спасибо за Вашу обратную связь, команда The Hook Area уже ознакомливается с ней 🤙',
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
      type: 'feedback',
      channel: 'telegram',
      externalUserId: 'user-1',
      idempotencyKey: 'telegram:chat-1:corr-1:feedback',
      payload: {
        feedbackText: 'Great service and music.',
      },
      metadata: {
        scenario: 'feedback',
        chatId: 'chat-1',
        correlationId: 'corr-1',
        createdAt: '2026-04-24T12:00:00.000Z',
      },
    });
  });

  it('empty text keeps await_text', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '   ' }),
        baseContext({ currentState: FEEDBACK_STATES.awaitText }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Напишите Ваши предложения или замечания я с радостью их передам руководству 😉',
            buttons: [[{ label: 'Отмена' }]],
          },
        ],
      },
      transition: {
        state: FEEDBACK_STATES.awaitText,
        stateData: {},
      },
    });

    expect(leadsService.createLead).not.toHaveBeenCalled();
  });

  it.each([FEEDBACK_STATES.awaitText, FEEDBACK_STATES.completed])(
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
