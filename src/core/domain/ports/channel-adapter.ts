import {
  BotResponse,
  Channel,
  DeliveryResult,
  IncomingEvent,
  ScenarioContext,
} from '../types';

export interface ChannelAdapter<TRawUpdate = unknown, TRenderedOutput = unknown> {
  readonly channel: Channel;

  normalize(update: TRawUpdate): Promise<IncomingEvent[]>;

  render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<TRenderedOutput[]>;

  deliver(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<DeliveryResult[]>;
}
