import { Channel, isChannel } from './channel';

export const INCOMING_EVENT_TYPES = [
  'message.text',
  'message.command',
  'button.callback',
  'conversation.started',
  'unknown',
] as const;

export type IncomingEventType = (typeof INCOMING_EVENT_TYPES)[number];

export interface IncomingEvent {
  id: string;
  type: IncomingEventType;
  occurredAt: Date;
  channel: Channel;
  chatId: string;
  userId: string;
  text?: string;
  command?: string;
  payload?: Record<string, unknown>;
  correlationId?: string;
}

export function isIncomingEvent(value: unknown): value is IncomingEvent {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.type === 'string' &&
    INCOMING_EVENT_TYPES.includes(value.type as IncomingEventType) &&
    value.occurredAt instanceof Date &&
    isChannel(value.channel) &&
    typeof value.chatId === 'string' &&
    typeof value.userId === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
