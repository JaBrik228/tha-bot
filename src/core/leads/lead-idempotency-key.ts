import { Channel, LeadType } from '@/core/domain';

export interface LeadIdempotencyKeyInput {
  channel: Channel;
  chatId: string;
  correlationId: string;
  type: LeadType;
}

export function buildLeadIdempotencyKey(
  input: LeadIdempotencyKeyInput,
): string {
  return [
    input.channel,
    input.chatId,
    input.correlationId,
    input.type,
  ].join(':');
}
