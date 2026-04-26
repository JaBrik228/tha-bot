import { isRecord } from '@/common/type-guards';
import { isUiMessage, type UiMessage } from './ui-message';

export interface BotResponse {
  messages: UiMessage[];
  metadata?: Record<string, unknown>;
}

export function isBotResponse(value: unknown): value is BotResponse {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.messages) &&
    value.messages.every((message) => isUiMessage(message))
  );
}
