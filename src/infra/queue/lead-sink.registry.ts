import { Injectable } from '@nestjs/common';

import { LeadSink } from '@/core/domain';
import { TelegramLeadSink } from '@/channels/telegram/telegram-lead.sink';

import { NoopLeadSink } from './noop-lead-sink';
import { WebhookLeadSink } from './webhook-lead-sink';

@Injectable()
export class LeadSinkRegistry {
  private readonly sinks: ReadonlyMap<string, LeadSink>;

  constructor(
    noopLeadSink: NoopLeadSink,
    telegramLeadSink: TelegramLeadSink,
    webhookLeadSink: WebhookLeadSink,
  ) {
    this.sinks = new Map(
      [noopLeadSink, telegramLeadSink, webhookLeadSink].map((sink) => [
        sink.kind,
        sink,
      ]),
    );
  }

  get(kind: string): LeadSink | undefined {
    return this.sinks.get(kind);
  }
}
