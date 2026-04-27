import { Inject, Injectable } from '@nestjs/common';

import { isRecord } from '@/common/type-guards';
import { CONTENT_MEDIA } from '@/content/media';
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
import { LeadsService, ReservationLeadFactory } from '@/core/leads';

import {
  IDLE_CONVERSATION_STATE,
  MAIN_MENU_SCREEN_ID,
} from '../flow/flow.constants';

import {
  getEventAction,
  isCancelCommand,
} from './navigation-handler.utils';
import {
  validateContact,
  validateGuestCount,
} from './reservation.validators';

export const RESERVATION_ACTIONS = {
  start: 'START_RESERVATION',
  cancel: 'CANCEL',
} as const;

export const RESERVATION_STATES = {
  awaitDateTime: 'reservation.await_date_time',
  awaitGuestCount: 'reservation.await_guest_count',
  awaitContact: 'reservation.await_contact',
  completed: 'reservation.completed',
} as const;

type ReservationState =
  (typeof RESERVATION_STATES)[keyof typeof RESERVATION_STATES];

type ReservationStateData = Record<string, unknown> & {
  dateTimeRaw?: string;
  guestCount?: number;
};

const CANCEL_BUTTON: UiButton = {
  id: 'reservation.cancel',
  label: 'Cancel',
  kind: 'callback',
  value: RESERVATION_ACTIONS.cancel,
};

@Injectable()
export class ReservationHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
    private readonly leadsService: LeadsService,
    private readonly reservationLeadFactory: ReservationLeadFactory,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    if (isStartReservation(event)) {
      return true;
    }

    return isReservationState(context.currentState);
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('ReservationHandler received unsupported input');
    }

    if (isReservationState(context.currentState) && isCancelReservation(event)) {
      return this.buildMainMenuResult();
    }

    if (isStartReservation(event)) {
      return {
        response: await this.messageResponse('reservation.prompt.date_time'),
        transition: {
          state: RESERVATION_STATES.awaitDateTime,
          stateData: {},
        },
      };
    }

    if (context.currentState === RESERVATION_STATES.awaitDateTime) {
      return this.handleDateTime(event);
    }

    if (context.currentState === RESERVATION_STATES.awaitGuestCount) {
      return this.handleGuestCount(event, context);
    }

    if (context.currentState === RESERVATION_STATES.awaitContact) {
      return this.handleContact(event, context);
    }

    return this.buildMainMenuResult();
  }

  private async handleDateTime(
    event: IncomingEvent,
  ): Promise<ScenarioHandleResult> {
    const dateTimeRaw = event.text?.trim();

    if (!dateTimeRaw) {
      return {
        response: await this.messageResponse('reservation.validation.date_time'),
        transition: {
          state: RESERVATION_STATES.awaitDateTime,
          stateData: {},
        },
      };
    }

    return {
      response: await this.messageResponse('reservation.prompt.guest_count'),
      transition: {
        state: RESERVATION_STATES.awaitGuestCount,
        stateData: { dateTimeRaw },
      },
    };
  }

  private async handleGuestCount(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    const stateData = toReservationStateData(context.state);
    const guestCount = validateGuestCount(event.text);

    if (!guestCount.valid || guestCount.value === undefined) {
      return {
        response: await this.messageResponse('reservation.validation.guest_count'),
        transition: {
          state: RESERVATION_STATES.awaitGuestCount,
          stateData,
        },
      };
    }

    return {
      response: await this.messageResponse('reservation.prompt.contact'),
      transition: {
        state: RESERVATION_STATES.awaitContact,
        stateData: {
          ...stateData,
          guestCount: guestCount.value,
        },
      },
    };
  }

  private async handleContact(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    const stateData = toReservationStateData(context.state);
    const contact = validateContact(event.text);

    if (!contact.valid || !contact.value) {
      return {
        response: await this.messageResponse('reservation.validation.contact'),
        transition: {
          state: RESERVATION_STATES.awaitContact,
          stateData,
        },
      };
    }

    if (!stateData.dateTimeRaw || stateData.guestCount === undefined) {
      return {
        response: await this.messageResponse('reservation.error.state_lost'),
        transition: {
          state: RESERVATION_STATES.awaitDateTime,
          stateData: {},
        },
      };
    }

    const lead = this.reservationLeadFactory.create({
      channel: context.channel,
      externalUserId: context.userId,
      username: context.username,
      chatId: context.chatId,
      correlationId: context.correlationId,
      dateTimeRaw: stateData.dateTimeRaw,
      guestCount: stateData.guestCount,
      contactRaw: contact.value,
      normalizedPhone: contact.normalizedPhone,
      createdAt: context.now,
    });

    await this.leadsService.createLead(lead);

    const mainMenu = await this.contentProvider.getScreen(MAIN_MENU_SCREEN_ID);

    return {
      response: {
        messages: [
          {
            kind: 'text',
            text: await this.contentProvider.getText({ key: 'reservation.success' }),
            media: {
              kind: 'photo',
              mediaKey: CONTENT_MEDIA.reservationSuccessImageKey,
            },
            buttons: mainMenu.message.buttons,
            metadata: {
              state: RESERVATION_STATES.completed,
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
      this.contentProvider.getText({ key: 'reservation.cancel.label' }),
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

function isStartReservation(event: IncomingEvent): boolean {
  return (
    getEventAction(event) === RESERVATION_ACTIONS.start ||
    event.text?.trim() === RESERVATION_ACTIONS.start
  );
}

function isCancelReservation(event: IncomingEvent): boolean {
  return (
    isCancelCommand(event) ||
    getEventAction(event)?.toUpperCase() === RESERVATION_ACTIONS.cancel
  );
}

function isReservationState(state: string): state is ReservationState {
  return Object.values(RESERVATION_STATES).includes(state as ReservationState);
}

function toReservationStateData(
  value: Readonly<Record<string, unknown>> | undefined,
): ReservationStateData {
  if (!isRecord(value)) {
    return {};
  }

  const stateData: ReservationStateData = {};

  if (typeof value.dateTimeRaw === 'string') {
    stateData.dateTimeRaw = value.dateTimeRaw;
  }

  if (typeof value.guestCount === 'number') {
    stateData.guestCount = value.guestCount;
  }

  return stateData;
}
