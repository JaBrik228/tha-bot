import { toNonEmptyString } from '@/common/string-utils';

export interface MaxTarget {
  kind: 'chat' | 'user';
  id: number;
  chatId: string;
}

export function parseMaxTargetFromChatId(chatId: string): MaxTarget {
  const target = readChatId(chatId);

  if (!target) {
    throw new Error(`Invalid MAX target id: ${chatId}`);
  }

  return target;
}

export function readMaxTargetConfig(
  config: Record<string, unknown>,
): MaxTarget | null {
  const explicitTarget = readExplicitTarget(config);

  if (explicitTarget) {
    return explicitTarget;
  }

  const userId = getNumericId(config.userId);

  if (userId !== null) {
    return toMaxTarget('user', userId);
  }

  return readChatId(config.chatId);
}

function readExplicitTarget(config: Record<string, unknown>): MaxTarget | null {
  const targetType = toNonEmptyString(config.targetType)?.toLowerCase();
  const targetId = getNumericId(config.targetId);

  if (!targetType || targetId === null) {
    return null;
  }

  if (targetType === 'user' || targetType === 'chat') {
    return toMaxTarget(targetType, targetId);
  }

  return null;
}

function readChatId(value: unknown): MaxTarget | null {
  const rawChatId = toNonEmptyString(value);

  if (rawChatId?.startsWith('user:')) {
    const id = getNumericId(rawChatId.slice('user:'.length));

    return id === null ? null : toMaxTarget('user', id);
  }

  if (rawChatId?.startsWith('chat:')) {
    const id = getNumericId(rawChatId.slice('chat:'.length));

    return id === null ? null : toMaxTarget('chat', id);
  }

  const id = getNumericId(value);

  return id === null ? null : toMaxTarget('chat', id);
}

function toMaxTarget(kind: MaxTarget['kind'], id: number): MaxTarget {
  return {
    kind,
    id,
    chatId: `${kind}:${id}`,
  };
}

function getNumericId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  const stringValue = toNonEmptyString(value);

  if (!stringValue) {
    return null;
  }

  const id = Number(stringValue);

  return Number.isFinite(id) ? id : null;
}
