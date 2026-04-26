import { Injectable } from '@nestjs/common';
import { DeliveryStatus, LeadDelivery, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class LeadDeliveriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.LeadDeliveryCreateInput): Promise<LeadDelivery> {
    return this.prisma.leadDelivery.create({ data });
  }

  findById(id: string): Promise<LeadDelivery | null> {
    return this.prisma.leadDelivery.findUnique({ where: { id } });
  }

  listPending(take = 100): Promise<LeadDelivery[]> {
    return this.prisma.leadDelivery.findMany({
      where: { status: DeliveryStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      take,
    });
  }

  async listSentDestinationIds(leadId: string): Promise<Set<string>> {
    const deliveries = await this.prisma.leadDelivery.findMany({
      where: {
        leadId,
        status: DeliveryStatus.SENT,
        destinationId: {
          not: null,
        },
      },
      select: {
        destinationId: true,
      },
    });

    return new Set(
      deliveries
        .map((delivery) => delivery.destinationId)
        .filter((destinationId): destinationId is string => Boolean(destinationId)),
    );
  }

  markSent(id: string, responseData?: Prisma.InputJsonValue): Promise<LeadDelivery> {
    return this.prisma.leadDelivery.update({
      where: { id },
      data: {
        status: DeliveryStatus.SENT,
        responseData,
        sentAt: new Date(),
      },
    });
  }

  markFailed(
    id: string,
    error: { code?: string; message: string; responseData?: Prisma.InputJsonValue },
  ): Promise<LeadDelivery> {
    return this.prisma.leadDelivery.update({
      where: { id },
      data: {
        status: DeliveryStatus.FAILED,
        errorCode: error.code,
        errorMessage: error.message,
        responseData: error.responseData,
      },
    });
  }
}
