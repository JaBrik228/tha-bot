import { isRecord } from '@/common/type-guards';
import {
  ContentProvider,
  IncomingEvent,
  ScenarioHandleResult,
} from '@/core/domain';

import {
  CANCEL_TEXT,
  IDLE_CONVERSATION_STATE,
  MAIN_MENU_SCREEN_ID,
} from '../flow/flow.constants';

export const NAVIGATION_ACTIONS = {
  openMenu: 'OPEN_MENU',
  openAbout: 'OPEN_ABOUT',
  openLoyaltyCard: 'OPEN_LOYALTY_CARD',
  backToMain: 'BACK_TO_MAIN',
} as const;

export async function buildScreenResult(
  contentProvider: ContentProvider,
  screenId: string,
): Promise<ScenarioHandleResult> {
  const screen = await contentProvider.getScreen(screenId);
  const isMainMenu = screenId === MAIN_MENU_SCREEN_ID;

  return {
    response: {
      messages: [screen.message],
    },
    transition: {
      state: isMainMenu ? IDLE_CONVERSATION_STATE : screenId,
      stateData: isMainMenu ? {} : { screenId },
    },
  };
}

export function getEventAction(event: IncomingEvent): string | null {
  if (!isRecord(event.payload)) {
    return null;
  }

  const action = event.payload.action;

  return typeof action === 'string' ? action : null;
}

export function isStartCommand(event: IncomingEvent): boolean {
  return getNormalizedCommand(event) === 'start';
}

export function isCancelCommand(event: IncomingEvent): boolean {
  const normalizedText = event.text?.trim().toLowerCase();

  return (
    getNormalizedCommand(event) === CANCEL_TEXT || normalizedText === CANCEL_TEXT
  );
}

function getNormalizedCommand(event: IncomingEvent): string | null {
  if (event.command) {
    return event.command.trim().replace(/^\//, '').toLowerCase();
  }

  if (event.text?.startsWith('/')) {
    return event.text.slice(1).trim().toLowerCase();
  }

  return null;
}
