import { IncomingEvent, ScenarioContext, ScenarioHandleResult } from '../types';

export const SCENARIO_HANDLERS = Symbol('SCENARIO_HANDLERS');

export interface ScenarioHandler {
  canHandle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): boolean | Promise<boolean>;

  handle(
    event: IncomingEvent,
    context: ScenarioContext,
  ): Promise<ScenarioHandleResult>;
}
