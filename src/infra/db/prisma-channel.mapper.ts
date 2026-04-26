import { Channel as PrismaChannel } from '@prisma/client';

import { Channel } from '@/core/domain';

const CORE_TO_PRISMA_CHANNEL: Record<Channel, PrismaChannel> = {
  telegram: PrismaChannel.TELEGRAM,
  max: PrismaChannel.MAX,
  vk: PrismaChannel.VK,
};

const PRISMA_TO_CORE_CHANNEL: Record<PrismaChannel, Channel> = {
  [PrismaChannel.TELEGRAM]: 'telegram',
  [PrismaChannel.MAX]: 'max',
  [PrismaChannel.VK]: 'vk',
};

export function toPrismaChannel(channel: Channel): PrismaChannel {
  return CORE_TO_PRISMA_CHANNEL[channel];
}

export function toCoreChannel(channel: PrismaChannel): Channel {
  return PRISMA_TO_CORE_CHANNEL[channel];
}
