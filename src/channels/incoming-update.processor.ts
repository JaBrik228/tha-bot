import { Injectable } from '@nestjs/common';

import {
  BotResponse,
  ChannelAdapter,
  DeliveryResult,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';
import { FlowEngineService } from '@/core/flow';

export interface CallbackAcknowledgingAdapter<
  TRawUpdate,
> extends ChannelAdapter<TRawUpdate> {
  answerCallback(event: IncomingEvent): Promise<void>;
}

export interface IncomingUpdateProcessorOptions {
  deliveryFailureMessage: string;
  interceptEvent?: (
    event: IncomingEvent,
    context: ScenarioContext,
  ) => Promise<BotResponse | null> | BotResponse | null;
}

@Injectable()
export class IncomingUpdateProcessor {
  constructor(private readonly flowEngine: FlowEngineService) {}

  async processUpdate<TRawUpdate>(
    update: TRawUpdate,
    adapter: CallbackAcknowledgingAdapter<TRawUpdate>,
    options: IncomingUpdateProcessorOptions,
  ): Promise<void> {
    const events = await adapter.normalize(update);
    await this.processEvents(events, adapter, options);
  }

  async processEvents<TRawUpdate>(
    events: IncomingEvent[],
    adapter: CallbackAcknowledgingAdapter<TRawUpdate>,
    options: IncomingUpdateProcessorOptions,
  ): Promise<void> {
    for (const event of events) {
      await this.acknowledgeIfNeeded(event, adapter);

      const context = toScenarioContext(event);
      const interceptedResponse = await options.interceptEvent?.(
        event,
        context,
      );

      if (interceptedResponse) {
        const results = await adapter.deliver(interceptedResponse, context);
        assertDeliverySucceeded(results, options.deliveryFailureMessage);
        continue;
      }

      await this.flowEngine.handle(event, async (response) => {
        const results = await adapter.deliver(response, context);
        assertDeliverySucceeded(results, options.deliveryFailureMessage);
      });
    }
  }

  private async acknowledgeIfNeeded<TRawUpdate>(
    event: IncomingEvent,
    adapter: CallbackAcknowledgingAdapter<TRawUpdate>,
  ): Promise<void> {
    if (event.type === 'button.callback') {
      await adapter.answerCallback(event);
    }
  }
}

function toScenarioContext(event: IncomingEvent): ScenarioContext {
  return {
    channel: event.channel,
    chatId: event.chatId,
    userId: event.userId,
    correlationId: event.correlationId ?? event.id,
    now: event.occurredAt,
    currentState: '',
  };
}

function assertDeliverySucceeded(
  results: DeliveryResult[],
  fallbackMessage: string,
): void {
  const failed = results.find((result) => result.status === 'failed');

  if (failed) {
    throw new Error(failed.error?.message ?? fallbackMessage);
  }
}
