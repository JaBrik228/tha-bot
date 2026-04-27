import { isRecord } from '@/common/type-guards';
import { toNonEmptyString } from '@/common/string-utils';
import { isUiButton, type UiButton } from './ui-button';

export const UI_MESSAGE_KINDS = ['text'] as const;
export const UI_MESSAGE_MEDIA_KINDS = ['photo'] as const;

export type UiMessageKind = (typeof UI_MESSAGE_KINDS)[number];
export type UiMessageMediaKind = (typeof UI_MESSAGE_MEDIA_KINDS)[number];

export interface UiMessageMedia {
  kind: UiMessageMediaKind;
  mediaKey: string;
}

export interface UiMessage {
  kind: UiMessageKind;
  text: string;
  buttons?: UiButton[][];
  media?: UiMessageMedia;
  metadata?: Record<string, unknown>;
}

export function isUiMessage(value: unknown): value is UiMessage {
  if (!isRecord(value)) {
    return false;
  }

  const hasValidButtons =
    value.buttons === undefined ||
    (Array.isArray(value.buttons) &&
      value.buttons.every(
        (row) => Array.isArray(row) && row.every((button) => isUiButton(button)),
      ));
  const hasValidMedia =
    value.media === undefined || isUiMessageMedia(value.media);

  return (
    typeof value.kind === 'string' &&
    UI_MESSAGE_KINDS.includes(value.kind as UiMessageKind) &&
    typeof value.text === 'string' &&
    hasValidButtons &&
    hasValidMedia
  );
}

export function isUiMessageMedia(value: unknown): value is UiMessageMedia {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.kind === 'string' &&
    UI_MESSAGE_MEDIA_KINDS.includes(value.kind as UiMessageMediaKind) &&
    typeof value.mediaKey === 'string' &&
    value.mediaKey.trim() !== ''
  );
}

export function getUiMessageMediaKey(message: UiMessage): string | undefined {
  return (
    toNonEmptyString(message.media?.mediaKey) ??
    toNonEmptyString(message.metadata?.mediaKey)
  );
}
