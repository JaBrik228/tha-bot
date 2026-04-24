import { isUiButton, UiButton } from './ui-button';

export const UI_MESSAGE_KINDS = ['text'] as const;

export type UiMessageKind = (typeof UI_MESSAGE_KINDS)[number];

export interface UiMessage {
  kind: UiMessageKind;
  text: string;
  buttons?: UiButton[][];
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

  return (
    typeof value.kind === 'string' &&
    UI_MESSAGE_KINDS.includes(value.kind as UiMessageKind) &&
    typeof value.text === 'string' &&
    hasValidButtons
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
