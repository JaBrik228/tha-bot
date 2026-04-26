import { Injectable } from '@nestjs/common';
import type { Update } from '@maxhub/max-bot-api/types';

import { isRecord } from '@/common/type-guards';
import { IncomingEvent } from '@/core/domain';

const MAX_CHANNEL = 'max' as const;

interface MaxTarget {
  chatId: string;
  targetKind: 'chat' | 'user';
  targetId: string;
}

@Injectable()
export class MaxMapper {
  toIncomingEvents(update: Update): IncomingEvent[] {
    const updateRecord = update as unknown;

    if (!isRecord(updateRecord)) {
      return [];
    }

    const updateType = this.readString(updateRecord.update_type);
    const occurredAt = this.readDate(updateRecord.timestamp);

    if (updateType === 'message_created' && isRecord(updateRecord.message)) {
      const event = this.mapMessage(occurredAt, updateRecord.message);
      return event ? [event] : [];
    }

    if (updateType === 'message_callback' && isRecord(updateRecord.callback)) {
      const event = this.mapCallback(occurredAt, updateRecord);
      return event ? [event] : [];
    }

    if (updateType === 'bot_started') {
      const event = this.mapBotStarted(occurredAt, updateRecord);
      return event ? [event] : [];
    }

    return [];
  }

  private mapMessage(
    occurredAt: Date,
    message: Record<string, unknown>,
  ): IncomingEvent | null {
    const body = message.body;
    const sender = message.sender;

    if (!isRecord(body)) {
      return null;
    }

    const text = this.readString(body.text);

    if (!text) {
      return null;
    }

    const target = this.readMessageTarget(message);
    const userId = isRecord(sender)
      ? this.readId(sender.user_id)
      : target?.targetId;

    if (!target || !userId) {
      return null;
    }

    const messageId = this.readId(body.mid);
    const command = this.parseCommand(text);
    const correlationId = this.eventId(
      'message_created',
      occurredAt,
      messageId,
    );

    return {
      id: correlationId,
      type: command ? 'message.command' : 'message.text',
      occurredAt,
      channel: MAX_CHANNEL,
      chatId: target.chatId,
      userId,
      username: isRecord(sender) ? this.readString(sender.username) : undefined,
      text,
      command: command?.name,
      payload: {
        ...target,
        messageId,
        ...(command?.args ? { args: command.args } : {}),
      },
      correlationId,
    };
  }

  private mapCallback(
    occurredAt: Date,
    update: Record<string, unknown>,
  ): IncomingEvent | null {
    const callback = update.callback;

    if (!isRecord(callback)) {
      return null;
    }

    const payload = this.readString(callback.payload);
    const callbackId = this.readString(callback.callback_id);
    const user = callback.user;
    const message = update.message;

    if (!payload || !callbackId || !isRecord(user)) {
      return null;
    }

    const userId = this.readId(user.user_id);
    const target = isRecord(message)
      ? this.readMessageTarget(message)
      : this.readUserTarget(userId);

    if (!target || !userId) {
      return null;
    }

    const messageId = isRecord(message)
      ? this.readMessageId(message)
      : undefined;
    const correlationId = this.eventId(
      'message_callback',
      occurredAt,
      callbackId,
    );

    return {
      id: correlationId,
      type: 'button.callback',
      occurredAt,
      channel: MAX_CHANNEL,
      chatId: target.chatId,
      userId,
      username: this.readString(user.username),
      text: payload,
      payload: {
        ...target,
        action: payload,
        callbackId,
        messageId,
      },
      correlationId,
    };
  }

  private mapBotStarted(
    occurredAt: Date,
    update: Record<string, unknown>,
  ): IncomingEvent | null {
    const user = update.user;
    const userId = isRecord(user) ? this.readId(user.user_id) : undefined;
    const chatId = this.readId(update.chat_id);

    if (!chatId || !userId) {
      return null;
    }

    const startPayload = this.readString(update.payload);
    const correlationId = this.eventId(
      'bot_started',
      occurredAt,
      `${chatId}:${userId}`,
    );

    return {
      id: correlationId,
      type: 'message.command',
      occurredAt,
      channel: MAX_CHANNEL,
      chatId,
      userId,
      username: isRecord(user) ? this.readString(user.username) : undefined,
      text: startPayload ? `/start ${startPayload}` : '/start',
      command: 'start',
      payload: {
        targetKind: 'chat',
        targetId: chatId,
        ...(startPayload ? { args: startPayload, startPayload } : {}),
      },
      correlationId,
    };
  }

  private readMessageTarget(
    message: Record<string, unknown>,
  ): MaxTarget | null {
    const recipient = message.recipient;
    const sender = message.sender;

    if (!isRecord(recipient)) {
      return null;
    }

    const chatId = this.readId(recipient.chat_id);

    if (chatId) {
      return {
        chatId,
        targetKind: 'chat',
        targetId: chatId,
      };
    }

    const recipientUserId = this.readId(recipient.user_id);
    const senderUserId = isRecord(sender)
      ? this.readId(sender.user_id)
      : undefined;

    return this.readUserTarget(recipientUserId ?? senderUserId);
  }

  private readUserTarget(userId: string | undefined): MaxTarget | null {
    if (!userId) {
      return null;
    }

    return {
      chatId: `user:${userId}`,
      targetKind: 'user',
      targetId: userId,
    };
  }

  private readMessageId(message: Record<string, unknown>): string | undefined {
    const body = message.body;

    return isRecord(body) ? this.readId(body.mid) : undefined;
  }

  private parseCommand(text: string): { name: string; args?: string } | null {
    const [commandToken, ...rest] = text.trim().split(/\s+/);

    if (!commandToken?.startsWith('/')) {
      return null;
    }

    const name = commandToken.slice(1).split('@')[0]?.toLowerCase();

    if (!name) {
      return null;
    }

    const args = rest.join(' ').trim();

    return args ? { name, args } : { name };
  }

  private eventId(kind: string, occurredAt: Date, localId?: string): string {
    const timestamp = occurredAt.getTime();

    return localId ? `${kind}:${timestamp}:${localId}` : `${kind}:${timestamp}`;
  }

  private readDate(value: unknown): Date {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return new Date();
    }

    return new Date(value < 10_000_000_000 ? value * 1000 : value);
  }

  private readId(value: unknown): string | undefined {
    if (typeof value === 'string' && value.trim() !== '') {
      return value;
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }

    return undefined;
  }

  private readString(value: unknown): string | undefined {
    return typeof value === 'string' && value.trim() !== '' ? value : undefined;
  }
}
