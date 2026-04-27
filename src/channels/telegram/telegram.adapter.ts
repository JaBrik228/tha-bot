import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from 'grammy';
import type { Message, Update } from 'grammy/types';

import { BotResponse, IncomingEvent, ScenarioContext } from '@/core/domain';
import { AppConfig } from '@/config/configuration';

import { DeliveringChannelAdapter } from '../delivering-channel-adapter';
import { TelegramMapper } from './telegram.mapper';
import { TelegramOutboundMessage, TelegramRenderer } from './telegram.renderer';

@Injectable()
export class TelegramAdapter extends DeliveringChannelAdapter<
  Update,
  TelegramOutboundMessage
> {
  private readonly bot: Bot | null;

  constructor(
    configService: ConfigService<AppConfig, true>,
    private readonly mapper: TelegramMapper,
    private readonly renderer: TelegramRenderer,
  ) {
    super(
      new Logger(TelegramAdapter.name),
      'telegram',
      {
        code: 'telegram_bot_token_missing',
        message: 'TELEGRAM_BOT_TOKEN is not configured.',
      },
      'telegram_send_failed',
      'Telegram send failed.',
    );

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

  async answerCallback(event: IncomingEvent): Promise<void> {
    const callbackQueryId = event.payload?.callbackQueryId;

    if (!this.bot || typeof callbackQueryId !== 'string') {
      return;
    }

    try {
      await this.bot.api.answerCallbackQuery(callbackQueryId);
    } catch (error) {
      this.logger.warn(
        `Telegram callback acknowledgement failed for ${callbackQueryId}: ${getErrorMessage(error)}`,
      );
    }
  }

  protected canDeliver(): boolean {
    return this.bot !== null;
  }

  protected async sendOutboundMessage(
    message: TelegramOutboundMessage,
  ): Promise<string[]> {
    if (!this.bot) {
      throw new Error('Telegram bot is not configured.');
    }

    const sentMessage = await this.send(message);

    return [String(sentMessage.message_id)];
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
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown Telegram API error';
}
