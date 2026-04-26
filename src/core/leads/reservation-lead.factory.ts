import { Injectable } from '@nestjs/common';

import { Channel } from '@/core/domain';
import { LeadDraft } from '@/core/domain/ports';
import { buildLeadIdempotencyKey } from './lead-idempotency-key';

export interface ReservationLeadFactoryInput {
  channel: Channel;
  externalUserId: string;
  username?: string;
  chatId: string;
  correlationId: string;
  dateTimeRaw: string;
  guestCount: number;
  contactRaw: string;
  normalizedPhone?: string;
  createdAt: Date;
}

@Injectable()
export class ReservationLeadFactory {
  create(input: ReservationLeadFactoryInput): LeadDraft {
    return {
      type: 'reservation',
      channel: input.channel,
      externalUserId: input.externalUserId,
      username: input.username,
      idempotencyKey: buildLeadIdempotencyKey({
        channel: input.channel,
        chatId: input.chatId,
        correlationId: input.correlationId,
        type: 'reservation',
      }),
      phone: input.normalizedPhone,
      payload: {
        dateTimeRaw: input.dateTimeRaw,
        guestCount: input.guestCount,
        contactRaw: input.contactRaw,
        normalizedPhone: input.normalizedPhone,
      },
      metadata: {
        scenario: 'reservation',
        chatId: input.chatId,
        correlationId: input.correlationId,
        createdAt: input.createdAt.toISOString(),
      },
    };
  }
}
