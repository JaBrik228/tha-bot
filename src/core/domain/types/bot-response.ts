import { isUiMessage, UiMessage } from './ui-message';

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
