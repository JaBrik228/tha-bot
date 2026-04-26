import { Injectable } from '@nestjs/common';
import { Channel, MessageLog, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class MessageLogsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.MessageLogCreateInput): Promise<MessageLog> {
    return this.prisma.messageLog.create({ data });
  }

  listByConversation(conversationId: string, take = 100): Promise<MessageLog[]> {
    return this.prisma.messageLog.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  listByExternalUser(
    channel: Channel,
    externalUserId: string,
    take = 100,
  ): Promise<MessageLog[]> {
    return this.prisma.messageLog.findMany({
      where: { channel, externalUserId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }
}
