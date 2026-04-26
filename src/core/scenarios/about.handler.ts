import { Inject, Injectable } from '@nestjs/common';

import { ContentProvider, CONTENT_PROVIDER } from '@/core/domain/ports';
import {
  IncomingEvent,
  ScenarioContext,
  ScenarioHandleResult,
  ScenarioHandler,
} from '@/core/domain';

import {
  buildScreenResult,
  getEventAction,
  NAVIGATION_ACTIONS,
} from './navigation-handler.utils';

@Injectable()
export class AboutHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    void context;

    return getEventAction(event) === NAVIGATION_ACTIONS.openAbout;
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('AboutHandler received unsupported input');
    }

    return buildScreenResult(this.contentProvider, 'about');
  }
}
