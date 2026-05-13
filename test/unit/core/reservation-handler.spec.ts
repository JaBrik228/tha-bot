import {
  ContentProvider,
  IncomingEvent,
  ScenarioContext,
  UI_ACTIONS,
} from '@/core/domain';
import { LeadsService, ReservationLeadFactory } from '@/core/leads';
import {
  RESERVATION_STATES,
  ReservationHandler,
} from '@/core/scenarios/reservation.handler';

describe('ReservationHandler', () => {
  const scenarioTexts: Record<string, string> = {
    'reservation.prompt.date_time':
      'На какую дату и время Вы бы хотели забронировать стол?',
    'reservation.validation.date_time':
      'Пожалуйста, укажите дату и время, на которые хотите забронировать стол.',
    'reservation.prompt.guest_count': 'Сколько человек планирует прийти?',
    'reservation.validation.guest_count':
      'Пожалуйста, укажите количество гостей цифрой.',
    'reservation.prompt.contact':
      'пришлите пожалуйста контактный номер для связи\nможете также указать Ваше имя',
    'reservation.validation.contact':
      'Пожалуйста, пришлите контактный номер для связи.\nМожете также указать Ваше имя.',
    'reservation.error.state_lost':
      'Данные бронирования не сохранились. Давайте начнем заново.',
    'reservation.success':
      '✅ мы получили уведомление о броне.\nНаш менеджер свяжется с Вами в ближайшее время. ждём Вас',
    'reservation.cancel.label': 'Отмена',
  };

  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
    buttons: [
      [
        {
          id: 'main.reserve',
          label: '🖊 Забронировать стол',
          kind: 'callback' as const,
          value: UI_ACTIONS.startReservation,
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
    getCarousel: jest.fn(),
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
    const event = createActionEvent(UI_ACTIONS.startReservation);

    expect(handler.canHandle(event, baseContext())).toBe(true);

    await expect(handler.handle(event, baseContext())).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: 'На какую дату и время Вы бы хотели забронировать стол?',
            buttons: [[{ label: 'Отмена' }]],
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
        messages: [
          {
            text: scenarioTexts['reservation.prompt.guest_count'],
            buttons: [[{ label: 'Отмена' }]],
          },
        ],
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
          {
            text: 'пришлите пожалуйста контактный номер для связи\nможете также указать Ваше имя',
            buttons: [[{ label: 'Отмена' }]],
          },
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
            text: scenarioTexts['reservation.validation.guest_count'],
            buttons: [[{ label: 'Отмена' }]],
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
            text: '✅ мы получили уведомление о броне.\nНаш менеджер свяжется с Вами в ближайшее время. ждём Вас',
            media: {
              kind: 'photo',
              mediaKey: 'reserved',
            },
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
          {
            text: scenarioTexts['reservation.validation.contact'],
            buttons: [[{ label: 'Отмена' }]],
          },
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
        createActionEvent(UI_ACTIONS.cancel),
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
