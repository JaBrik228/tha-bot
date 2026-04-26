import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import type { Update } from '@maxhub/max-bot-api/types';

import { DeliveryResult, IncomingEvent, ScenarioContext } from '@/core/domain';
import { FlowEngineService } from '@/core/flow';

import { MaxAdapter } from './max.adapter';

@Controller('max')
export class MaxController {
  constructor(
    private readonly maxAdapter: MaxAdapter,
    private readonly flowEngine: FlowEngineService,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async handleWebhook(@Body() update: Update): Promise<{ ok: true }> {
    const events = await this.maxAdapter.normalize(update);

    for (const event of events) {
      await this.acknowledgeIfNeeded(event);
      await this.flowEngine.handle(event, async (response) => {
        const results = await this.maxAdapter.deliver(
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
      await this.maxAdapter.answerCallback(event);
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
      throw new Error(failed.error?.message ?? 'MAX response delivery failed.');
    }
  }
}
