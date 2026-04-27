import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Update } from '@maxhub/max-bot-api/types';

import { AppConfig } from '@/config/configuration';
import { BotResponse, IncomingEvent } from '@/core/domain';

import { IncomingUpdateProcessor } from '../incoming-update.processor';
import { assertWebhookSecret } from '../webhook-secret';
import { MaxAdapter } from './max.adapter';
import { MAX_GET_MY_ID_ACTION } from './max.constants';

@Controller('max')
export class MaxController {
  constructor(
    private readonly maxAdapter: MaxAdapter,
    private readonly incomingUpdateProcessor: IncomingUpdateProcessor,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(
    @Body() update: Update,
    @Headers('x-max-bot-api-secret') webhookSecret?: string,
  ): Promise<{ ok: true }> {
    this.assertWebhookSecret(webhookSecret);

    await this.incomingUpdateProcessor.processUpdate(update, this.maxAdapter, {
      deliveryFailureMessage: 'MAX response delivery failed.',
      interceptEvent: (event) =>
        this.shouldReturnMaxUserId(event)
          ? this.buildMaxUserIdResponse(event)
          : null,
    });

    return { ok: true };
  }

  private assertWebhookSecret(actualSecret: string | undefined): void {
    const expectedSecret = this.configService.get('max.webhookSecret', {
      infer: true,
    });

    assertWebhookSecret(
      actualSecret,
      expectedSecret,
      'Invalid MAX webhook secret.',
    );
  }

  private shouldReturnMaxUserId(event: IncomingEvent): boolean {
    return event.payload?.action === MAX_GET_MY_ID_ACTION;
  }

  private buildMaxUserIdResponse(event: IncomingEvent): BotResponse {
    return {
      messages: [
        {
          kind: 'text',
          text: `Ваш ID в MAX: ${event.userId}`,
          metadata: {
            temporary: true,
          },
        },
      ],
    };
  }
}
