import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from '@maxhub/max-bot-api';
import type { Message, Update } from '@maxhub/max-bot-api/types';

import { AppConfig } from '@/config/configuration';
import {
  BotResponse,
  ChannelAdapter,
  DeliveryResult,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';

import { MaxMapper } from './max.mapper';
import { MaxOutboundMessage, MaxRenderer } from './max.renderer';

@Injectable()
export class MaxAdapter implements ChannelAdapter<Update, MaxOutboundMessage> {
  readonly channel = 'max' as const;

  private readonly logger = new Logger(MaxAdapter.name);
  private readonly bot: Bot | null;

  constructor(
    configService: ConfigService<AppConfig, true>,
    private readonly mapper: MaxMapper,
    private readonly renderer: MaxRenderer,
  ) {
    const token = configService.get('max.botToken', { infer: true });
    this.bot = token ? new Bot(token) : null;
  }

  normalize(update: Update): Promise<IncomingEvent[]> {
    return Promise.resolve(this.mapper.toIncomingEvents(update));
  }

  async render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<MaxOutboundMessage[]> {
    return this.renderer.render(response, context);
  }

  async deliver(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<DeliveryResult[]> {
    const renderedMessages = await this.render(response, context);

    if (renderedMessages.length === 0) {
      return [];
    }

    if (!this.bot) {
      return renderedMessages.map((message) =>
        this.failedResult(message.chatId, context, {
          code: 'max_bot_token_missing',
          message: 'MAX_BOT_TOKEN is not configured.',
        }),
      );
    }

    const results: DeliveryResult[] = [];

    for (const message of renderedMessages) {
      results.push(await this.deliverMessage(message, context));
    }

    return results;
  }

  async answerCallback(event: IncomingEvent): Promise<void> {
    const callbackId = event.payload?.callbackId;

    if (!this.bot || typeof callbackId !== 'string') {
      return;
    }

    await this.bot.api.answerOnCallback(callbackId);
  }

  private async deliverMessage(
    message: MaxOutboundMessage,
    context: ScenarioContext,
  ): Promise<DeliveryResult> {
    if (!this.bot) {
      return this.failedResult(message.chatId, context, {
        code: 'max_bot_token_missing',
        message: 'MAX_BOT_TOKEN is not configured.',
      });
    }

    try {
      const sentMessage = await this.send(message);

      return {
        channel: this.channel,
        chatId: message.chatId,
        status: 'sent',
        messageIds: [sentMessage.body.mid],
        deliveredAt: new Date(),
        correlationId: context.correlationId,
      };
    } catch (error) {
      this.logger.error(error);

      return this.failedResult(message.chatId, context, {
        code: 'max_send_failed',
        message: error instanceof Error ? error.message : 'MAX send failed.',
      });
    }
  }

  private async send(message: MaxOutboundMessage): Promise<Message> {
    if (!this.bot) {
      throw new Error('MAX bot is not configured.');
    }

    if (message.target.kind === 'user') {
      return this.bot.api.sendMessageToUser(
        message.target.id,
        message.text,
        message.options,
      );
    }

    return this.bot.api.sendMessageToChat(
      message.target.id,
      message.text,
      message.options,
    );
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
