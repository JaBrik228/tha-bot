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
import { FeedbackLeadFactory, LeadsService } from '@/core/leads';

import {
  IDLE_CONVERSATION_STATE,
  MAIN_MENU_SCREEN_ID,
} from '../flow/flow.constants';

import { getEventAction, isCancelCommand } from './navigation-handler.utils';

export const FEEDBACK_ACTIONS = {
  start: 'START_FEEDBACK',
  cancel: 'CANCEL',
} as const;

export const FEEDBACK_STATES = {
  awaitText: 'feedback.await_text',
  completed: 'feedback.completed',
} as const;

type FeedbackState = (typeof FEEDBACK_STATES)[keyof typeof FEEDBACK_STATES];

const CANCEL_BUTTON: UiButton = {
  id: 'feedback.cancel',
  label: 'Cancel',
  kind: 'callback',
  value: FEEDBACK_ACTIONS.cancel,
};

@Injectable()
export class FeedbackHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
    private readonly leadsService: LeadsService,
    private readonly feedbackLeadFactory: FeedbackLeadFactory,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    if (isStartFeedback(event)) {
      return true;
    }

    return isFeedbackState(context.currentState);
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('FeedbackHandler received unsupported input');
    }

    if (isFeedbackState(context.currentState) && isCancelFeedback(event)) {
      return this.buildMainMenuResult();
    }

    if (isStartFeedback(event)) {
      return {
        response: await this.messageResponse('feedback.prompt'),
        transition: {
          state: FEEDBACK_STATES.awaitText,
          stateData: {},
        },
      };
    }

    const feedbackText = event.text?.trim();

    if (!feedbackText) {
      return {
        response: await this.messageResponse('feedback.validation.empty'),
        transition: {
          state: FEEDBACK_STATES.awaitText,
          stateData: {},
        },
      };
    }

    const lead = this.feedbackLeadFactory.create({
      channel: context.channel,
      externalUserId: context.userId,
      username: context.username,
      chatId: context.chatId,
      correlationId: context.correlationId,
      feedbackText,
      createdAt: context.now,
    });

    await this.leadsService.createLead(lead);

    const mainMenu = await this.contentProvider.getScreen(MAIN_MENU_SCREEN_ID);

    return {
      response: {
        messages: [
          {
            kind: 'text',
            text: await this.contentProvider.getText({ key: 'feedback.success' }),
            buttons: mainMenu.message.buttons,
            metadata: {
              state: FEEDBACK_STATES.completed,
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
      this.contentProvider.getText({ key: 'feedback.cancel.label' }),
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

function isStartFeedback(event: IncomingEvent): boolean {
  return (
    getEventAction(event) === FEEDBACK_ACTIONS.start ||
    event.text?.trim() === FEEDBACK_ACTIONS.start
  );
}

function isCancelFeedback(event: IncomingEvent): boolean {
  return (
    isCancelCommand(event) ||
    getEventAction(event)?.toUpperCase() === FEEDBACK_ACTIONS.cancel
  );
}

function isFeedbackState(state: string): state is FeedbackState {
  return Object.values(FEEDBACK_STATES).includes(state as FeedbackState);
}
