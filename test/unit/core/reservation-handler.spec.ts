import {
  ContentProvider,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';
import { LeadsService, ReservationLeadFactory } from '@/core/leads';
import {
  RESERVATION_ACTIONS,
  RESERVATION_STATES,
  ReservationHandler,
} from '@/core/scenarios/reservation.handler';

describe('ReservationHandler', () => {
  const scenarioTexts: Record<string, string> = {
    'reservation.prompt.date_time':
      'When should we reserve the table? Send date and time.',
    'reservation.validation.date_time': 'Send date and time as text.',
    'reservation.prompt.guest_count': 'How many guests?',
    'reservation.validation.guest_count':
      'Send a positive whole number of guests.',
    'reservation.prompt.contact': 'Send a contact phone or name.',
    'reservation.validation.contact': 'Send a non-empty contact.',
    'reservation.error.state_lost':
      'Reservation details were lost. Let us start again.',
    'reservation.success':
      'Reservation request is created. We will contact you soon.',
    'reservation.cancel.label': 'Cancel',
  };

  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
    buttons: [
      [
        {
          id: 'main.reserve',
          label: 'Reserve',
          kind: 'callback' as const,
          value: RESERVATION_ACTIONS.start,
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

  const handler = new ReservationHandler(
    contentProvider,
    leadsService as unknown as LeadsService,
    new ReservationLeadFactory(),
  );

  beforeEach(() => {
    jest.clearAllMocks();
    leadsService.createLead.mockResolvedValue({
      id: 'lead-1',
      type: 'reservation',
      channel: 'telegram',
      externalUserId: 'user-1',
      createdAt: new Date('2026-04-24T12:00:00.000Z'),
      updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    });
  });

  it('START_RESERVATION asks for date/time', async () => {
    const event = createActionEvent(RESERVATION_ACTIONS.start);

    expect(handler.canHandle(event, baseContext())).toBe(true);

    await expect(handler.handle(event, baseContext())).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'When should we reserve the table? Send date and time.',
            buttons: [[{ label: 'Cancel' }]],
          },
        ],
      },
      transition: {
        state: RESERVATION_STATES.awaitDateTime,
        stateData: {},
      },
    });
  });

  it('text in await_date_time saves raw date/time and asks guest count', async () => {
    await expect(
      handler.handle(
        createEvent({ text: 'Tomorrow at 19:00' }),
        baseContext({
          currentState: RESERVATION_STATES.awaitDateTime,
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [{ text: 'How many guests?', buttons: [[{ label: 'Cancel' }]] }],
      },
      transition: {
        state: RESERVATION_STATES.awaitGuestCount,
        stateData: { dateTimeRaw: 'Tomorrow at 19:00' },
      },
    });
  });

  it('valid integer in await_guest_count saves guest count and asks contact', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '4' }),
        baseContext({
          currentState: RESERVATION_STATES.awaitGuestCount,
          state: { dateTimeRaw: 'Tomorrow at 19:00' },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          { text: 'Send a contact phone or name.', buttons: [[{ label: 'Cancel' }]] },
        ],
      },
      transition: {
        state: RESERVATION_STATES.awaitContact,
        stateData: {
          dateTimeRaw: 'Tomorrow at 19:00',
          guestCount: 4,
        },
      },
    });
  });

  it('invalid guest count keeps await_guest_count', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '0' }),
        baseContext({
          currentState: RESERVATION_STATES.awaitGuestCount,
          state: { dateTimeRaw: 'Tomorrow at 19:00' },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Send a positive whole number of guests.',
            buttons: [[{ label: 'Cancel' }]],
          },
        ],
      },
      transition: {
        state: RESERVATION_STATES.awaitGuestCount,
        stateData: { dateTimeRaw: 'Tomorrow at 19:00' },
      },
    });
    expect(leadsService.createLead.mock.calls).toHaveLength(0);
  });

  it('text in await_contact creates a reservation lead, shows success, and resets idle', async () => {
    await expect(
      handler.handle(
        createEvent({ text: '+7 (999) 111-22-33' }),
        baseContext({
          currentState: RESERVATION_STATES.awaitContact,
          state: {
            dateTimeRaw: 'Tomorrow at 19:00',
            guestCount: 4,
          },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'Reservation request is created. We will contact you soon.',
            buttons: mainMenuMessage.buttons,
          },
        ],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    });

    expect(leadsService.createLead.mock.calls).toEqual([
      [
        {
          type: 'reservation',
          channel: 'telegram',
          externalUserId: 'user-1',
          idempotencyKey: 'telegram:chat-1:corr-1:reservation',
          phone: '+79991112233',
          payload: {
            dateTimeRaw: 'Tomorrow at 19:00',
            guestCount: 4,
            contactRaw: '+7 (999) 111-22-33',
            normalizedPhone: '+79991112233',
          },
          metadata: {
            scenario: 'reservation',
            chatId: 'chat-1',
            correlationId: 'corr-1',
            createdAt: '2026-04-24T12:00:00.000Z',
          },
        },
      ],
    ]);
  });

  it('empty contact keeps await_contact', async () => {
    await expect(
      handler.handle(
        createEvent({ text: ' ' }),
        baseContext({
          currentState: RESERVATION_STATES.awaitContact,
          state: {
            dateTimeRaw: 'Tomorrow at 19:00',
            guestCount: 4,
          },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          { text: 'Send a non-empty contact.', buttons: [[{ label: 'Cancel' }]] },
        ],
      },
      transition: {
        state: RESERVATION_STATES.awaitContact,
        stateData: {
          dateTimeRaw: 'Tomorrow at 19:00',
          guestCount: 4,
        },
      },
    });
    expect(leadsService.createLead.mock.calls).toHaveLength(0);
  });

  it.each([
    RESERVATION_STATES.awaitDateTime,
    RESERVATION_STATES.awaitGuestCount,
    RESERVATION_STATES.awaitContact,
    RESERVATION_STATES.completed,
  ])('text CANCEL from %s resets to idle and shows main menu', async (state) => {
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
  });

  it('CANCEL action from a reservation state resets to idle and shows main menu', async () => {
    await expect(
      handler.handle(
        createActionEvent(RESERVATION_ACTIONS.cancel),
        baseContext({ currentState: RESERVATION_STATES.awaitGuestCount }),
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
  });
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
