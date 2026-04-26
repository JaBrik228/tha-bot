import { Inject, Injectable } from '@nestjs/common';

import {
  IncomingEvent,
  PROCESSED_UPDATE_STORE,
  ProcessedUpdateStore,
} from '@/core/domain';

@Injectable()
export class IdempotencyService {
  constructor(
    @Inject(PROCESSED_UPDATE_STORE)
    private readonly processedUpdateStore: ProcessedUpdateStore,
  ) {}

  async begin(event: IncomingEvent): Promise<boolean> {
    return this.processedUpdateStore.createReceived(
      event.channel,
      event.id,
      this.toPayload(event),
    );
  }

  async markProcessed(event: IncomingEvent): Promise<void> {
    await this.processedUpdateStore.markProcessed(event.channel, event.id);
  }

  async markFailed(event: IncomingEvent, error: unknown): Promise<void> {
    await this.processedUpdateStore.markFailed(
      event.channel,
      event.id,
      error instanceof Error ? error.message : 'Unknown flow engine error',
    );
  }

  private toPayload(event: IncomingEvent): Record<string, unknown> {
    return {
      ...event,
      occurredAt: event.occurredAt.toISOString(),
    };
  }
}
