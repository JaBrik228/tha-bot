import { Inject, Injectable } from '@nestjs/common';

import { ContentProvider, CONTENT_PROVIDER } from '@/core/domain/ports';
import {
  IncomingEvent,
  ScenarioContext,
  ScenarioHandleResult,
  ScenarioHandler,
} from '@/core/domain';

import { MAIN_MENU_SCREEN_ID } from '../flow/flow.constants';

import {
  buildScreenResult,
  getEventAction,
  isCancelCommand,
  isStartCommand,
  NAVIGATION_ACTIONS,
} from './navigation-handler.utils';

@Injectable()
export class MainMenuHandler implements ScenarioHandler {
  constructor(
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
  ) {}

  canHandle(event: IncomingEvent, context: ScenarioContext): boolean {
    void context;

    return (
      isStartCommand(event) ||
      isCancelCommand(event) ||
      getEventAction(event) === NAVIGATION_ACTIONS.backToMain
    );
  }

  async handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult> {
    if (!this.canHandle(event, context)) {
      throw new Error('MainMenuHandler received unsupported input');
    }

    return buildScreenResult(this.contentProvider, MAIN_MENU_SCREEN_ID);
  }
}
