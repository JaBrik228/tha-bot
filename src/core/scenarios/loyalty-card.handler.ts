import { Inject, Injectable } from '@nestjs/common';

import { ContentProvider, CONTENT_PROVIDER } from '@/core/domain/ports';
import {
  IncomingEvent,
  ScenarioContext,
  ScenarioHandleResult,
  ScenarioHandler,
  UI_ACTIONS,
} from '@/core/domain';

import { buildScreenResult, getEventAction } from './navigation-handler.utils';

@Injectable()
export class LoyaltyCardHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    void context;

    return getEventAction(event) === UI_ACTIONS.openLoyaltyCard;
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('LoyaltyCardHandler received unsupported input');
    }

    return buildScreenResult(this.contentProvider, 'loyalty_card');
  }
}
