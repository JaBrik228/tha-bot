import {
  CONTENT_IDS,
  ContentProvider,
  IncomingEvent,
  ScenarioContext,
  UI_ACTIONS,
  UiButton,
} from '@/core/domain';
import { HookahSliderHandler } from '@/core/scenarios/hookah-slider.handler';

describe('HookahSliderHandler', () => {
  const HOOKAH_SLIDER_CAROUSEL_ID = CONTENT_IDS.hookahSliderCarousel;
  const carousel = {
    id: HOOKAH_SLIDER_CAROUSEL_ID,
    slides: [
      {
        id: 'slide-1',
        mediaKey: 'hookah-slide-classic',
        caption: 'First caption',
      },
      {
        id: 'slide-2',
        mediaKey: 'hookah-slide-bright',
        caption: 'Second caption',
      },
      {
        id: 'slide-3',
        mediaKey: 'hookah-slide-signature',
        caption: 'Third caption',
      },
    ],
  } as const;

  const menuCatalogMessage = {
    kind: 'text' as const,
    text: 'Menu catalog',
  };

  const contentProvider: jest.Mocked<ContentProvider> = {
    getText: jest.fn(),
    getCarousel: jest.fn((carouselId: string) => {
      if (carouselId === HOOKAH_SLIDER_CAROUSEL_ID) {
        return Promise.resolve(carousel);
      }

      return Promise.reject(new Error(`Unexpected carousel "${carouselId}"`));
    }),
    getScreen: jest.fn((screenId: string) => {
      if (screenId === 'menu_catalog') {
        return Promise.resolve({ id: screenId, message: menuCatalogMessage });
      }

      return Promise.reject(new Error(`Unexpected screen "${screenId}"`));
    }),
  };

  const handler = new HookahSliderHandler(contentProvider);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the slider from the first slide', async () => {
    const event = createActionEvent(UI_ACTIONS.openHookahSlider);

    expect(handler.canHandle(event, baseContext())).toBe(true);

    await expect(handler.handle(event, baseContext())).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: '1/3\n\nFirst caption',
            media: {
              kind: 'photo',
              mediaKey: 'hookah-slide-classic',
            },
            metadata: {
              screenId: HOOKAH_SLIDER_CAROUSEL_ID,
              slideIndex: 0,
              slideCount: 3,
            },
          },
        ],
      },
      transition: {
        state: HOOKAH_SLIDER_CAROUSEL_ID,
        stateData: {
          slideIndex: 0,
        },
      },
    });

    const result = await handler.handle(event, baseContext());

    expect(
      findButton(
        result.response.messages[0]?.buttons,
        UI_ACTIONS.hookahSliderPrev,
      ),
    ).toBeUndefined();
    expect(
      findButton(
        result.response.messages[0]?.buttons,
        UI_ACTIONS.hookahSliderNext,
      ),
    ).toBeDefined();
    expect(
      findButton(
        result.response.messages[0]?.buttons,
        UI_ACTIONS.hookahSliderBackToMenu,
      ),
    ).toBeDefined();
  });

  it('moves to the next slide and keeps state in sync', async () => {
    await expect(
      handler.handle(
        createActionEvent(UI_ACTIONS.hookahSliderNext),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 0,
          },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [
          {
            text: '2/3\n\nSecond caption',
            media: {
              kind: 'photo',
              mediaKey: 'hookah-slide-bright',
            },
          },
        ],
      },
      transition: {
        state: HOOKAH_SLIDER_CAROUSEL_ID,
        stateData: {
          slideIndex: 1,
        },
      },
    });
  });

  it('keeps the first slide when prev is pressed on the boundary', async () => {
    await expect(
      handler.handle(
        createActionEvent(UI_ACTIONS.hookahSliderPrev),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 0,
          },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [{ text: '1/3\n\nFirst caption' }],
      },
      transition: {
        stateData: {
          slideIndex: 0,
        },
      },
    });
  });

  it('keeps the last slide when next is pressed on the boundary', async () => {
    const result = await handler.handle(
      createActionEvent(UI_ACTIONS.hookahSliderNext),
      baseContext({
        currentState: HOOKAH_SLIDER_CAROUSEL_ID,
        state: {
          slideIndex: 2,
        },
      }),
    );

    expect(result).toMatchObject({
      response: {
        messages: [{ text: '3/3\n\nThird caption' }],
      },
      transition: {
        stateData: {
          slideIndex: 2,
        },
      },
    });
    expect(
      findButton(result.response.messages[0]?.buttons, UI_ACTIONS.hookahSliderNext),
    ).toBeUndefined();
  });

  it('returns back to menu_catalog', async () => {
    await expect(
      handler.handle(
        createActionEvent(UI_ACTIONS.hookahSliderBackToMenu),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 1,
          },
        }),
      ),
    ).resolves.toEqual({
      response: {
        messages: [menuCatalogMessage],
      },
      transition: {
        state: 'menu_catalog',
        stateData: {
          screenId: 'menu_catalog',
        },
      },
    });
  });

  it('normalizes broken state data through isRecord fallback', async () => {
    await expect(
      handler.handle(
        createEvent({ text: 'show current' }),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 'oops',
          } as unknown as Record<string, unknown>,
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [{ text: '1/3\n\nFirst caption' }],
      },
      transition: {
        stateData: {
          slideIndex: 0,
        },
      },
    });
  });

  it('does not capture unrelated callback actions while active', () => {
    expect(
      handler.canHandle(
        createActionEvent(UI_ACTIONS.startReservation),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 1,
          },
        }),
      ),
    ).toBe(false);
  });

  it('re-renders the current slide on arbitrary text input in active state', async () => {
    await expect(
      handler.handle(
        createEvent({ text: 'hello there' }),
        baseContext({
          currentState: HOOKAH_SLIDER_CAROUSEL_ID,
          state: {
            slideIndex: 1,
          },
        }),
      ),
    ).resolves.toMatchObject({
      response: {
        messages: [{ text: '2/3\n\nSecond caption' }],
      },
      transition: {
        stateData: {
          slideIndex: 1,
        },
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

function findButton(
  rows: readonly (readonly UiButton[])[] | undefined,
  value: string,
): UiButton | undefined {
  return rows?.flat().find((button) => button.value === value);
}
