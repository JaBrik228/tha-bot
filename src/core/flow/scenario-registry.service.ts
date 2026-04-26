import { Inject, Injectable } from '@nestjs/common';

import {
  IncomingEvent,
  SCENARIO_HANDLERS,
  ScenarioContext,
  ScenarioHandler,
} from '@/core/domain';

@Injectable()
export class ScenarioRegistry {
  constructor(
    @Inject(SCENARIO_HANDLERS)
    private readonly handlers: readonly ScenarioHandler[],
  ) {}

  async resolve(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandler | null> {
    for (const handler of this.handlers) {
      if (await handler.canHandle(event, context)) {
        return handler;
      }
    }

    return null;
  }
}
