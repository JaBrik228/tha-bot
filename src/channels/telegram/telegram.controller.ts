import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import type { Update } from 'grammy/types';

import { FlowEngineService } from '@/core/flow';
import { DeliveryResult, IncomingEvent, ScenarioContext } from '@/core/domain';

import { TelegramAdapter } from './telegram.adapter';

@Controller('telegram')
export class TelegramController {
  constructor(
    private readonly telegramAdapter: TelegramAdapter,
    private readonly flowEngine: FlowEngineService,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(@Body() update: Update): Promise<{ ok: true }> {
    const events = await this.telegramAdapter.normalize(update);

    for (const event of events) {
      await this.acknowledgeIfNeeded(event);
      await this.flowEngine.handle(event, async (response) => {
        const results = await this.telegramAdapter.deliver(
          response,
          this.toContext(event),
        );

        this.assertDeliverySucceeded(results);
      });
    }

    return { ok: true };
  }

  private async acknowledgeIfNeeded(event: IncomingEvent): Promise<void> {
    if (event.type === 'button.callback') {
      await this.telegramAdapter.answerCallback(event);
    }
  }

  private toContext(event: IncomingEvent): ScenarioContext {
    return {
      channel: event.channel,
      chatId: event.chatId,
      userId: event.userId,
      correlationId: event.correlationId ?? event.id,
      now: event.occurredAt,
      currentState: '',
    };
  }

  private assertDeliverySucceeded(results: DeliveryResult[]): void {
    const failed = results.find((result) => result.status === 'failed');

    if (failed) {
      throw new Error(
        failed.error?.message ?? 'Telegram response delivery failed.',
      );
    }
  }
}
