import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Bot } from '@maxhub/max-bot-api';
import type { Message } from '@maxhub/max-bot-api/types';

import { AppConfig } from '@/config/configuration';
import { DeliveryResult, LeadDestination } from '@/core/domain';

import { DeliveringLeadSink, LeadSendResult } from '../delivering-lead-sink';
import { MaxTarget, readMaxTargetConfig } from './max-target';

@Injectable()
export class MaxLeadSink extends DeliveringLeadSink<Bot, MaxTarget> {
  constructor(configService: ConfigService<AppConfig, true>) {
    const token = configService.get('max.botToken', { infer: true });
    super('max', token, (botToken) => new Bot(botToken));
  }

  protected resolveTarget(config: Record<string, unknown>): MaxTarget | null {
    return readMaxTargetConfig(config);
  }

  protected get targetMissingError(): NonNullable<DeliveryResult['error']> {
    return {
      code: 'MAX_TARGET_MISSING',
      message:
        'MAX destination config must include a userId, chatId, or targetId.',
    };
  }

  protected get botTokenMissingError(): NonNullable<DeliveryResult['error']> {
    return {
      code: 'MAX_BOT_TOKEN_MISSING',
      message: 'MAX bot token is not configured.',
    };
  }

  protected toDeliveryError(
    error: unknown,
  ): NonNullable<DeliveryResult['error']> {
    return {
      code: 'MAX_DELIVERY_FAILED',
      message: error instanceof Error ? error.message : 'MAX delivery failed.',
    };
  }

  protected async sendLead(
    bot: Bot,
    target: MaxTarget,
    text: string,
    destination: LeadDestination,
  ): Promise<LeadSendResult> {
    const sentMessage = await sendToTarget(bot, target, text, {
      notify:
        destination.config.disableNotification === true ? false : undefined,
    });

    return {
      messageIds: [sentMessage.body.mid],
      responseData: {
        messageId: sentMessage.body.mid,
        targetKind: target.kind,
      },
    };
  }
}

function sendToTarget(
  bot: Bot,
  target: MaxTarget,
  text: string,
  options: { notify?: boolean },
): Promise<Message> {
  const extra =
    options.notify === undefined ? undefined : { notify: options.notify };

  if (target.kind === 'user') {
    return bot.api.sendMessageToUser(target.id, text, extra);
  }

  return bot.api.sendMessageToChat(target.id, text, extra);
}
