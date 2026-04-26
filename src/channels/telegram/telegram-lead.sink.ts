import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from 'grammy';

import { AppConfig } from '@/config/configuration';
import {
  DeliveryResult,
  Lead,
  LeadDeliveryContext,
  LeadDestination,
  LeadSink,
} from '@/core/domain';
import { formatLeadForManagers } from '@/core/leads';

@Injectable()
export class TelegramLeadSink implements LeadSink {
  readonly kind = 'telegram';

  private readonly defaultBot: Bot | null;
  private readonly botsByToken = new Map<string, Bot>();

  constructor(configService: ConfigService<AppConfig, true>) {
    const token = configService.get('telegram.botToken', { infer: true });
    this.defaultBot = token ? new Bot(token) : null;
  }

  async deliver(
    lead: Lead,
    destination: LeadDestination,
    context: LeadDeliveryContext,
  ): Promise<DeliveryResult> {
    const chatId = getChatId(destination.config.chatId);

    if (!chatId) {
      return this.failedResult(lead, destination, chatId, {
        code: 'TELEGRAM_CHAT_ID_MISSING',
        message: 'Telegram destination config must include a chatId.',
      });
    }

    const bot = this.getBot(destination.config.botToken);

    if (!bot) {
      return this.failedResult(lead, destination, chatId, {
        code: 'TELEGRAM_BOT_TOKEN_MISSING',
        message: 'Telegram bot token is not configured.',
      });
    }

    try {
      const sentMessage = await bot.api.sendMessage(
        chatId,
        formatLeadForManagers(lead),
        {
          disable_notification:
            destination.config.disableNotification === true,
        },
      );

      return {
        channel: 'telegram',
        chatId,
        destinationId: destination.id,
        destinationKind: destination.kind,
        status: 'sent',
        messageIds: [String(sentMessage.message_id)],
        deliveredAt: new Date(),
        correlationId: getString(lead.metadata?.correlationId),
        responseData: {
          messageId: sentMessage.message_id,
          eventType: context.eventType,
          attempt: context.attempt,
        },
      };
    } catch (error) {
      return this.failedResult(lead, destination, chatId, {
        code: 'TELEGRAM_DELIVERY_FAILED',
        message: error instanceof Error ? error.message : 'Telegram delivery failed.',
      });
    }
  }

  private getBot(tokenValue: unknown): Bot | null {
    const token = getString(tokenValue);

    if (!token) {
      return this.defaultBot;
    }

    const cachedBot = this.botsByToken.get(token);

    if (cachedBot) {
      return cachedBot;
    }

    const bot = new Bot(token);
    this.botsByToken.set(token, bot);

    return bot;
  }

  private failedResult(
    lead: Lead,
    destination: LeadDestination,
    chatId: string | undefined,
    error: NonNullable<DeliveryResult['error']>,
  ): DeliveryResult {
    return {
      channel: 'telegram',
      chatId,
      destinationId: destination.id,
      destinationKind: destination.kind,
      status: 'failed',
      messageIds: [],
      error,
      deliveredAt: new Date(),
      correlationId: getString(lead.metadata?.correlationId),
    };
  }
}

function getChatId(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return getString(value);
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== ''
    ? value.trim()
    : undefined;
}
