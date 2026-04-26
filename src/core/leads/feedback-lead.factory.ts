import { Injectable } from '@nestjs/common';

import { Channel } from '@/core/domain';
import { LeadDraft } from '@/core/domain/ports';
import { buildLeadIdempotencyKey } from './lead-idempotency-key';

export interface FeedbackLeadFactoryInput {
  channel: Channel;
  externalUserId: string;
  username?: string;
  chatId: string;
  correlationId: string;
  feedbackText: string;
  createdAt: Date;
}

@Injectable()
export class FeedbackLeadFactory {
  create(input: FeedbackLeadFactoryInput): LeadDraft {
    return {
      type: 'feedback',
      channel: input.channel,
      externalUserId: input.externalUserId,
      username: input.username,
      idempotencyKey: buildLeadIdempotencyKey({
        channel: input.channel,
        chatId: input.chatId,
        correlationId: input.correlationId,
        type: 'feedback',
      }),
      payload: {
        feedbackText: input.feedbackText,
      },
      metadata: {
        scenario: 'feedback',
        chatId: input.chatId,
        correlationId: input.correlationId,
        createdAt: input.createdAt.toISOString(),
      },
    };
  }
}
