import { Logger } from '@nestjs/common';

import {
  BotResponse,
  Channel,
  ChannelAdapter,
  DeliveryResult,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';

export interface ChatAddressedOutboundMessage {
  chatId: string;
}

export abstract class DeliveringChannelAdapter<
  TRawUpdate,
  TOutboundMessage extends ChatAddressedOutboundMessage,
> implements ChannelAdapter<TRawUpdate, TOutboundMessage> {
  protected constructor(
    protected readonly logger: Logger,
    readonly channel: Channel,
    private readonly missingTransportError: NonNullable<
      DeliveryResult['error']
    >,
    private readonly sendFailureCode: string,
    private readonly sendFailureMessage: string,
  ) {}

  abstract normalize(update: TRawUpdate): Promise<IncomingEvent[]>;

  abstract render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<TOutboundMessage[]>;

  async deliver(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<DeliveryResult[]> {
    const renderedMessages = await this.render(response, context);

    if (renderedMessages.length === 0) {
      return [];
    }

    if (!this.canDeliver()) {
      return renderedMessages.map((message) =>
        this.failedResult(message.chatId, context, this.missingTransportError),
      );
    }

    const results: DeliveryResult[] = [];

    for (const message of renderedMessages) {
      results.push(await this.deliverMessage(message, context));
    }

    return results;
  }

  protected abstract canDeliver(): boolean;

  protected abstract sendOutboundMessage(
    message: TOutboundMessage,
  ): Promise<string[]>;

  private async deliverMessage(
    message: TOutboundMessage,
    context: ScenarioContext,
  ): Promise<DeliveryResult> {
    try {
      const messageIds = await this.sendOutboundMessage(message);

      return {
        channel: this.channel,
        chatId: message.chatId,
        status: 'sent',
        messageIds,
        deliveredAt: new Date(),
        correlationId: context.correlationId,
      };
    } catch (error) {
      this.logger.error(error);

      return this.failedResult(message.chatId, context, {
        code: this.sendFailureCode,
        message:
          error instanceof Error ? error.message : this.sendFailureMessage,
      });
    }
  }

  private failedResult(
    chatId: string,
    context: ScenarioContext,
    error: DeliveryResult['error'],
  ): DeliveryResult {
    return {
      channel: this.channel,
      chatId,
      status: 'failed',
      messageIds: [],
      error,
      deliveredAt: new Date(),
      correlationId: context.correlationId,
    };
  }
}
