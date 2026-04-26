import { Inject, Injectable } from '@nestjs/common';

import {
  ContentProvider,
  CONTENT_PROVIDER,
  IncomingEvent,
  ScenarioContext,
  ScenarioHandleResult,
  ScenarioHandler,
  UiButton,
  UiMessage,
} from '@/core/domain';
import { LeadsService, PromoLeadFactory } from '@/core/leads';

import {
  IDLE_CONVERSATION_STATE,
  MAIN_MENU_SCREEN_ID,
} from '../flow/flow.constants';

import { getEventAction, isCancelCommand } from './navigation-handler.utils';

export const PROMO_ACTIONS = {
  start: 'START_PROMO',
  cancel: 'CANCEL',
} as const;

export const PROMO_STATES = {
  awaitCode: 'promo.await_code',
  completed: 'promo.completed',
} as const;

const MAX_PROMO_CODE_LENGTH = 32;

type PromoState = (typeof PROMO_STATES)[keyof typeof PROMO_STATES];

const CANCEL_BUTTON: UiButton = {
  id: 'promo.cancel',
  label: 'Cancel',
  kind: 'callback',
  value: PROMO_ACTIONS.cancel,
};

@Injectable()
export class PromoHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
    private readonly leadsService: LeadsService,
    private readonly promoLeadFactory: PromoLeadFactory,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    if (isStartPromo(event)) {
      return true;
    }

    return isPromoState(context.currentState);
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('PromoHandler received unsupported input');
    }

    if (isPromoState(context.currentState) && isCancelPromo(event)) {
      return this.buildMainMenuResult();
    }

    if (isStartPromo(event)) {
      return {
        response: await this.messageResponse('promo.prompt'),
        transition: {
          state: PROMO_STATES.awaitCode,
          stateData: {},
        },
      };
    }

    const promoCode = normalizePromoCode(event.text);

    if (!promoCode) {
      return {
        response: await this.messageResponse('promo.validation.empty'),
        transition: {
          state: PROMO_STATES.awaitCode,
          stateData: {},
        },
      };
    }

    const lead = this.promoLeadFactory.create({
      channel: context.channel,
      externalUserId: context.userId,
      username: context.username,
      chatId: context.chatId,
      correlationId: context.correlationId,
      promoCode,
      originalPromoCode: event.text?.trim() ?? promoCode,
      createdAt: context.now,
    });

    await this.leadsService.createLead(lead);

    const mainMenu = await this.contentProvider.getScreen(MAIN_MENU_SCREEN_ID);

    return {
      response: {
        messages: [
          {
            kind: 'text',
            text: await this.contentProvider.getText({ key: 'promo.success' }),
            buttons: mainMenu.message.buttons,
            metadata: {
              state: PROMO_STATES.completed,
            },
          },
        ],
      },
      transition: {
        state: IDLE_CONVERSATION_STATE,
        stateData: {},
      },
    };
  }

  private async buildMainMenuResult(): Promise<ScenarioHandleResult> {
    const mainMenu = await this.contentProvider.getScreen(MAIN_MENU_SCREEN_ID);

    return {
      response: {
        messages: [mainMenu.message],
      },
      transition: {
        state: IDLE_CONVERSATION_STATE,
        stateData: {},
      },
    };
  }

  private async messageResponse(textKey: string): Promise<{ messages: UiMessage[] }> {
    const [text, cancelLabel] = await Promise.all([
      this.contentProvider.getText({ key: textKey }),
      this.contentProvider.getText({ key: 'promo.cancel.label' }),
    ]);

    return {
      messages: [
        {
          kind: 'text',
          text,
          buttons: [[{ ...CANCEL_BUTTON, label: cancelLabel }]],
        },
      ],
    };
  }
}

function isStartPromo(event: IncomingEvent): boolean {
  return (
    getEventAction(event) === PROMO_ACTIONS.start ||
    event.text?.trim() === PROMO_ACTIONS.start
  );
}

function isCancelPromo(event: IncomingEvent): boolean {
  return (
    isCancelCommand(event) ||
    getEventAction(event)?.toUpperCase() === PROMO_ACTIONS.cancel
  );
}

function isPromoState(state: string): state is PromoState {
  return Object.values(PROMO_STATES).includes(state as PromoState);
}

function normalizePromoCode(value: string | undefined): string | null {
  const trimmed = value?.trim();

  if (!trimmed) {
    return null;
  }

  return trimmed.slice(0, MAX_PROMO_CODE_LENGTH).toUpperCase();
}
