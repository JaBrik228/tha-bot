import { Injectable } from '@nestjs/common';
import { Channel, ChannelUser, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class ChannelUsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.ChannelUserCreateInput): Promise<ChannelUser> {
    return this.prisma.channelUser.create({ data });
  }

  findById(id: string): Promise<ChannelUser | null> {
    return this.prisma.channelUser.findUnique({ where: { id } });
  }

  findByExternalUser(
    channel: Channel,
    externalUserId: string,
  ): Promise<ChannelUser | null> {
    return this.prisma.channelUser.findUnique({
      where: { channel_externalUserId: { channel, externalUserId } },
    });
  }

  upsertByExternalUser(
    channel: Channel,
    externalUserId: string,
    data: Omit<Prisma.ChannelUserUncheckedCreateInput, 'channel' | 'externalUserId'>,
  ): Promise<ChannelUser> {
    return this.prisma.channelUser.upsert({
      where: { channel_externalUserId: { channel, externalUserId } },
      create: {
        ...data,
        channel,
        externalUserId,
      },
      update: {
        ...data,
        lastSeenAt: new Date(),
      },
    });
  }
}
