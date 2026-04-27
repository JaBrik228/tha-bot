import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Update } from 'grammy/types';

import { AppConfig } from '@/config/configuration';

import { IncomingUpdateProcessor } from '../incoming-update.processor';
import { assertWebhookSecret } from '../webhook-secret';
import { TelegramAdapter } from './telegram.adapter';

@Controller('telegram')
export class TelegramController {
  constructor(
    private readonly telegramAdapter: TelegramAdapter,
    private readonly incomingUpdateProcessor: IncomingUpdateProcessor,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Body() update: Update,
    @Headers('x-telegram-bot-api-secret-token') webhookSecret?: string,
  ): Promise<{ ok: true }> {
    this.assertWebhookSecret(webhookSecret);

    await this.incomingUpdateProcessor.processUpdate(
      update,
      this.telegramAdapter,
      {
        deliveryFailureMessage: 'Telegram response delivery failed.',
      },
    );

    return { ok: true };
  }

  private assertWebhookSecret(actualSecret: string | undefined): void {
    const expectedSecret = this.configService.get('telegram.webhookSecret', {
      infer: true,
    });

    assertWebhookSecret(
      actualSecret,
      expectedSecret,
      'Invalid Telegram webhook secret.',
    );
  }
}
