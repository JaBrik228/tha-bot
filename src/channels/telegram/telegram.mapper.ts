import { Injectable } from '@nestjs/common';
import type { Update } from 'grammy/types';

import { isRecord } from '@/common/type-guards';
import { IncomingEvent } from '@/core/domain';

const TELEGRAM_CHANNEL = 'telegram' as const;

@Injectable()
export class TelegramMapper {
  toIncomingEvents(update: Update): IncomingEvent[] {
    const updateRecord = update as unknown;

    if (!isRecord(updateRecord)) {
      return [];
    }

    const updateId = this.readUpdateId(updateRecord);
    const occurredAt = new Date();
    const message = updateRecord.message;
    const callbackQuery = updateRecord.callback_query;

    if (isRecord(message)) {
      const event = this.mapMessage(updateId, occurredAt, message);
      return event ? [event] : [];
    }

    if (isRecord(callbackQuery)) {
      const event = this.mapCallbackQuery(updateId, occurredAt, callbackQuery);
      return event ? [event] : [];
    }

    return [];
  }

  private mapMessage(
    updateId: string,
    occurredAt: Date,
    message: Record<string, unknown>,
  ): IncomingEvent | null {
    const chat = message.chat;
    const from = message.from;
    const text = this.readString(message.text);

    if (!isRecord(chat) || !text) {
      return null;
    }

    const chatId = this.readId(chat.id);
    const userId = isRecord(from) ? this.readId(from.id) : chatId;

    if (!chatId || !userId) {
      return null;
    }

    const messageId = this.readId(message.message_id);
    const command = this.parseCommand(text);

    return {
      id: this.eventId(updateId, messageId),
      type: command ? 'message.command' : 'message.text',
      occurredAt,
      channel: TELEGRAM_CHANNEL,
      chatId,
      userId,
      username: isRecord(from) ? this.readString(from.username) : undefined,
      text,
      command: command?.name,
      payload: command?.args ? { args: command.args } : undefined,
      correlationId: updateId,
    };
  }

  private mapCallbackQuery(
    updateId: string,
    occurredAt: Date,
    callbackQuery: Record<string, unknown>,
  ): IncomingEvent | null {
    const from = callbackQuery.from;
    const message = callbackQuery.message;
    const data = this.readString(callbackQuery.data);

    if (!isRecord(from) || !isRecord(message) || !data) {
      return null;
    }

    const chat = message.chat;

    if (!isRecord(chat)) {
      return null;
    }

    const chatId = this.readId(chat.id);
    const userId = this.readId(from.id);

    if (!chatId || !userId) {
      return null;
    }

    const callbackQueryId = this.readString(callbackQuery.id);
    const messageId = this.readId(message.message_id);

    return {
      id: this.eventId(updateId, callbackQueryId ?? messageId),
      type: 'button.callback',
      occurredAt,
      channel: TELEGRAM_CHANNEL,
      chatId,
      userId,
      username: this.readString(from.username),
      text: data,
      payload: {
        action: data,
        callbackQueryId,
        messageId,
      },
      correlationId: updateId,
    };
  }

  private parseCommand(
    text: string,
  ): { name: string; args?: string } | null {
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

  private readUpdateId(update: Record<string, unknown>): string {
    return this.readId(update.update_id) ?? crypto.randomUUID();
  }

  private eventId(updateId: string, localId?: string): string {
    return localId ? `${updateId}:${localId}` : updateId;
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
