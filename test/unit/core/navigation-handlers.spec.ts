import { ContentProvider } from '@/core/domain/ports';
import { IncomingEvent, ScenarioContext } from '@/core/domain';
import { AboutHandler } from '@/core/scenarios/about.handler';
import { MainMenuHandler } from '@/core/scenarios/main-menu.handler';
import { MenuCatalogHandler } from '@/core/scenarios/menu-catalog.handler';

describe('Navigation scenario handlers', () => {
  const mainMenuMessage = {
    kind: 'text' as const,
    text: 'Main menu',
  };
  const menuCatalogMessage = {
    kind: 'text' as const,
    text: 'Menu catalog',
  };
  const aboutMessage = {
    kind: 'text' as const,
    text: 'About',
  };

  const contentProvider: jest.Mocked<ContentProvider> = {
    getText: jest.fn(),
    getCarousel: jest.fn(),
    getScreen: jest.fn((screenId: string) => {
      if (screenId === 'main_menu') {
        return Promise.resolve({ id: screenId, message: mainMenuMessage });
      }

      if (screenId === 'menu_catalog') {
        return Promise.resolve({ id: screenId, message: menuCatalogMessage });
      }

      if (screenId === 'about') {
        return Promise.resolve({ id: screenId, message: aboutMessage });
      }

      return Promise.reject(new Error(`Unexpected screen "${screenId}"`));
    }),
  };

  const context: ScenarioContext = {
    channel: 'telegram',
    chatId: 'chat-1',
    userId: 'user-1',
    correlationId: 'corr-1',
    now: new Date('2026-04-24T12:00:00.000Z'),
    currentState: 'idle',
    state: {},
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('MainMenuHandler handles /start and returns main menu response', async () => {
    const handler = new MainMenuHandler(contentProvider);
    const event = createEvent({ text: '/start', command: '/start' });

    expect(handler.canHandle(event, context)).toBe(true);

    await expect(handler.handle(event, context)).resolves.toEqual({
      response: {
        messages: [mainMenuMessage],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    });
  });

  it('MenuCatalogHandler handles OPEN_MENU action', async () => {
    const handler = new MenuCatalogHandler(contentProvider);
    const event = createActionEvent('OPEN_MENU');

    expect(handler.canHandle(event, context)).toBe(true);

    await expect(handler.handle(event, context)).resolves.toEqual({
      response: {
        messages: [menuCatalogMessage],
      },
      transition: {
        state: 'menu_catalog',
        stateData: { screenId: 'menu_catalog' },
      },
    });
  });

  it('AboutHandler handles OPEN_ABOUT action', async () => {
    const handler = new AboutHandler(contentProvider);
    const event = createActionEvent('OPEN_ABOUT');

    expect(handler.canHandle(event, context)).toBe(true);

    await expect(handler.handle(event, context)).resolves.toEqual({
      response: {
        messages: [aboutMessage],
      },
      transition: {
        state: 'about',
        stateData: { screenId: 'about' },
      },
    });
  });

  it('MainMenuHandler handles BACK_TO_MAIN action', async () => {
    const handler = new MainMenuHandler(contentProvider);
    const event = createActionEvent('BACK_TO_MAIN');

    expect(handler.canHandle(event, context)).toBe(true);

    await expect(handler.handle(event, context)).resolves.toEqual({
      response: {
        messages: [mainMenuMessage],
      },
      transition: {
        state: 'idle',
        stateData: {},
      },
    });
  });

  it('ignores unrelated actions', () => {
    const mainMenuHandler = new MainMenuHandler(contentProvider);
    const menuCatalogHandler = new MenuCatalogHandler(contentProvider);
    const aboutHandler = new AboutHandler(contentProvider);
    const event = createActionEvent('UNKNOWN_ACTION');

    expect(mainMenuHandler.canHandle(event, context)).toBe(false);
    expect(menuCatalogHandler.canHandle(event, context)).toBe(false);
    expect(aboutHandler.canHandle(event, context)).toBe(false);
  });
});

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
