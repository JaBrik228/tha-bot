import { Injectable } from '@nestjs/common';

import {
  DeliveryResult,
  Lead,
  LeadDeliveryContext,
  LeadDestination,
  LeadSink,
} from '@/core/domain';

@Injectable()
export class NoopLeadSink implements LeadSink {
  readonly kind = 'noop';

  deliver(
    lead: Lead,
    destination: LeadDestination,
    context: LeadDeliveryContext,
  ): Promise<DeliveryResult> {
    return Promise.resolve({
      destinationId: destination.id,
      destinationKind: destination.kind,
      status: 'skipped',
      messageIds: [],
      deliveredAt: new Date(),
      correlationId: getString(lead.metadata?.correlationId),
      responseData: {
        sink: this.kind,
        eventType: context.eventType,
        leadId: lead.id,
        destinationId: destination.id,
        attempt: context.attempt,
      },
    });
  }
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
