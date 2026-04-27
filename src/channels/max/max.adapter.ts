import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from '@maxhub/max-bot-api';
import type { Message, Update } from '@maxhub/max-bot-api/types';

import { AppConfig } from '@/config/configuration';
import { BotResponse, IncomingEvent, ScenarioContext } from '@/core/domain';

import { DeliveringChannelAdapter } from '../delivering-channel-adapter';
import { MaxMapper } from './max.mapper';
import { MaxOutboundMessage, MaxRenderer } from './max.renderer';

@Injectable()
export class MaxAdapter extends DeliveringChannelAdapter<
  Update,
  MaxOutboundMessage
> {
  private readonly bot: Bot | null;

  constructor(
    configService: ConfigService<AppConfig, true>,
    private readonly mapper: MaxMapper,
    private readonly renderer: MaxRenderer,
  ) {
    super(
      new Logger(MaxAdapter.name),
      'max',
      {
        code: 'max_bot_token_missing',
        message: 'MAX_BOT_TOKEN is not configured.',
      },
      'max_send_failed',
      'MAX send failed.',
    );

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

  async answerCallback(event: IncomingEvent): Promise<void> {
    const callbackId = event.payload?.callbackId;

    if (!this.bot || typeof callbackId !== 'string') {
      return;
    }

    try {
      await this.bot.api.answerOnCallback(callbackId, {
        notification: 'OK',
      });
    } catch (error) {
      this.logger.warn(
        `MAX callback acknowledgement failed for ${callbackId}: ${getErrorMessage(error)}`,
      );
    }
  }

  protected canDeliver(): boolean {
    return this.bot !== null;
  }

  protected async sendOutboundMessage(
    message: MaxOutboundMessage,
  ): Promise<string[]> {
    if (!this.bot) {
      throw new Error('MAX bot is not configured.');
    }

    const sentMessage = await this.send(message);

    return [sentMessage.body.mid];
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
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown MAX API error';
}
