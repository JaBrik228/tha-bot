import { Injectable } from '@nestjs/common';

import { Channel } from '@/core/domain';
import { LeadDraft } from '@/core/domain/ports';
import { buildLeadIdempotencyKey } from './lead-idempotency-key';

export interface PromoLeadFactoryInput {
  channel: Channel;
  externalUserId: string;
  username?: string;
  chatId: string;
  correlationId: string;
  promoCode: string;
  originalPromoCode: string;
  createdAt: Date;
}

@Injectable()
export class PromoLeadFactory {
  create(input: PromoLeadFactoryInput): LeadDraft {
    return {
      type: 'promo',
      channel: input.channel,
      externalUserId: input.externalUserId,
      username: input.username,
      idempotencyKey: buildLeadIdempotencyKey({
        channel: input.channel,
        chatId: input.chatId,
        correlationId: input.correlationId,
        type: 'promo',
      }),
      payload: {
        promoCode: input.promoCode,
        originalPromoCode: input.originalPromoCode,
      },
      metadata: {
        scenario: 'promo',
        chatId: input.chatId,
        correlationId: input.correlationId,
        createdAt: input.createdAt.toISOString(),
      },
    };
  }
}
