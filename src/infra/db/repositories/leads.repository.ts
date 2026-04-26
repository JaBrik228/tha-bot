import { Injectable } from '@nestjs/common';
import { Channel, Lead, LeadStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class LeadsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.LeadCreateInput): Promise<Lead> {
    return this.prisma.lead.create({ data });
  }

  findById(id: string): Promise<Lead | null> {
    return this.prisma.lead.findUnique({ where: { id } });
  }

  findByIdempotencyKey(idempotencyKey: string): Promise<Lead | null> {
    return this.prisma.lead.findUnique({ where: { idempotencyKey } });
  }

  findFirstByExternalUser(
    channel: Channel,
    externalUserId: string,
  ): Promise<Lead | null> {
    return this.prisma.lead.findFirst({
      where: {
        channel,
        externalUserId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  listByStatus(status: LeadStatus, take = 100): Promise<Lead[]> {
    return this.prisma.lead.findMany({
      where: { status },
      orderBy: { createdAt: 'asc' },
      take,
    });
  }

  listPendingDelivery(take = 100): Promise<Lead[]> {
    return this.prisma.lead.findMany({
      where: { status: LeadStatus.NEW },
      orderBy: { createdAt: 'asc' },
      take,
    });
  }

  updateStatus(id: string, status: LeadStatus): Promise<Lead> {
    return this.prisma.lead.update({
      where: { id },
      data: {
        status,
        closedAt: status === LeadStatus.CLOSED ? new Date() : undefined,
      },
    });
  }
}
