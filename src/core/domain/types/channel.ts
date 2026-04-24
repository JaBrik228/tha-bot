export const CHANNELS = ['telegram', 'max', 'vk'] as const;

export type Channel = (typeof CHANNELS)[number];

export function isChannel(value: unknown): value is Channel {
  return typeof value === 'string' && CHANNELS.includes(value as Channel);
}
