export const UI_BUTTON_KINDS = ['reply', 'callback', 'url'] as const;

export type UiButtonKind = (typeof UI_BUTTON_KINDS)[number];

export interface UiButton {
  id: string;
  label: string;
  kind: UiButtonKind;
  value: string;
  metadata?: Record<string, unknown>;
}

export function isUiButton(value: unknown): value is UiButton {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.value === 'string' &&
    typeof value.kind === 'string' &&
    UI_BUTTON_KINDS.includes(value.kind as UiButtonKind)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
