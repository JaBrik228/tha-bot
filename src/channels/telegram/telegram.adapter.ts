import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from 'grammy';
import type { Message, Update } from 'grammy/types';

import {
  BotResponse,
  ChannelAdapter,
  DeliveryResult,
  IncomingEvent,
  ScenarioContext,
} from '@/core/domain';
import { AppConfig } from '@/config/configuration';

import { TelegramMapper } from './telegram.mapper';
import {
  TelegramOutboundMessage,
  TelegramRenderer,
} from './telegram.renderer';

@Injectable()
export class TelegramAdapter
  implements ChannelAdapter<Update, TelegramOutboundMessage>
{
  readonly channel = 'telegram' as const;

  private readonly logger = new Logger(TelegramAdapter.name);
  private readonly bot: Bot | null;

  constructor(
    configService: ConfigService<AppConfig, true>,
    private readonly mapper: TelegramMapper,
    private readonly renderer: TelegramRenderer,
  ) {
    const token = configService.get('telegram.botToken', { infer: true });
    this.bot = token ? new Bot(token) : null;
  }

  normalize(update: Update): Promise<IncomingEvent[]> {
    return Promise.resolve(this.mapper.toIncomingEvents(update));
  }

  async render(
    response: BotResponse,
    context: ScenarioContext,
  ): Promise<TelegramOutboundMessage[]> {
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
          code: 'telegram_bot_token_missing',
          message: 'TELEGRAM_BOT_TOKEN is not configured.',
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
    const callbackQueryId = event.payload?.callbackQueryId;

    if (!this.bot || typeof callbackQueryId !== 'string') {
      return;
    }

    await this.bot.api.answerCallbackQuery(callbackQueryId);
  }

  private async deliverMessage(
    message: TelegramOutboundMessage,
    context: ScenarioContext,
  ): Promise<DeliveryResult> {
    if (!this.bot) {
      return this.failedResult(message.chatId, context, {
        code: 'telegram_bot_token_missing',
        message: 'TELEGRAM_BOT_TOKEN is not configured.',
      });
    }

    try {
      const sentMessage = await this.send(message);

      return {
        channel: this.channel,
        chatId: message.chatId,
        status: 'sent',
        messageIds: [String(sentMessage.message_id)],
        deliveredAt: new Date(),
        correlationId: context.correlationId,
      };
    } catch (error) {
      this.logger.error(error);

      return this.failedResult(message.chatId, context, {
        code: 'telegram_send_failed',
        message: error instanceof Error ? error.message : 'Telegram send failed.',
      });
    }
  }

  private async send(message: TelegramOutboundMessage): Promise<Message> {
    if (!this.bot) {
      throw new Error('Telegram bot is not configured.');
    }

    if (message.method === 'sendMessage') {
      return this.bot.api.sendMessage(
        message.chatId,
        message.text,
        message.options,
      );
    }

    if (message.method === 'sendPhoto') {
      return this.bot.api.sendPhoto(message.chatId, message.media, {
        caption: message.caption,
        ...message.options,
      });
    }

    if (message.method === 'sendVideo') {
      return this.bot.api.sendVideo(message.chatId, message.media, {
        caption: message.caption,
        ...message.options,
      });
    }

    return this.bot.api.sendDocument(message.chatId, message.media, {
      caption: message.caption,
      ...message.options,
    });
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
