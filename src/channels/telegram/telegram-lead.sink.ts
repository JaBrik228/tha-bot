import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from 'grammy';

import { AppConfig } from '@/config/configuration';
import { DeliveryResult, LeadDestination } from '@/core/domain';
import { toNonEmptyString } from '@/common/string-utils';

import {
  DeliveringLeadSink,
  LeadDeliveryTarget,
  LeadSendResult,
} from '../delivering-lead-sink';

interface TelegramLeadTarget extends LeadDeliveryTarget {
  chatId: string;
}

@Injectable()
export class TelegramLeadSink extends DeliveringLeadSink<
  Bot,
  TelegramLeadTarget
> {
  constructor(configService: ConfigService<AppConfig, true>) {
    const token = configService.get('telegram.botToken', { infer: true });
    super('telegram', token, (botToken) => new Bot(botToken));
  }

  protected resolveTarget(
    config: Record<string, unknown>,
  ): TelegramLeadTarget | null {
    const chatId = getChatId(config.chatId);

    return chatId ? { chatId } : null;
  }

  protected get targetMissingError(): NonNullable<DeliveryResult['error']> {
    return {
      code: 'TELEGRAM_CHAT_ID_MISSING',
      message: 'Telegram destination config must include a chatId.',
    };
  }

  protected get botTokenMissingError(): NonNullable<DeliveryResult['error']> {
    return {
      code: 'TELEGRAM_BOT_TOKEN_MISSING',
      message: 'Telegram bot token is not configured.',
    };
  }

  protected toDeliveryError(
    error: unknown,
  ): NonNullable<DeliveryResult['error']> {
    return {
      code: 'TELEGRAM_DELIVERY_FAILED',
      message:
        error instanceof Error ? error.message : 'Telegram delivery failed.',
    };
  }

  protected async sendLead(
    bot: Bot,
    target: TelegramLeadTarget,
    text: string,
    destination: LeadDestination,
  ): Promise<LeadSendResult> {
    const sentMessage = await bot.api.sendMessage(target.chatId, text, {
      disable_notification: destination.config.disableNotification === true,
    });

    return {
      messageIds: [String(sentMessage.message_id)],
      responseData: {
        messageId: sentMessage.message_id,
      },
    };
  }
}

function getChatId(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return toNonEmptyString(value);
}
