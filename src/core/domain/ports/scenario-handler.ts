import { BotResponse, IncomingEvent, ScenarioContext } from '../types';

export interface ScenarioHandler {
  canHandle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): boolean | Promise<boolean>;

  handle(event: IncomingEvent, context: ScenarioContext): Promise<BotResponse>;
}
