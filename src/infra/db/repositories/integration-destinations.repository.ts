import { Injectable } from '@nestjs/common';
import { IntegrationDestination, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma.service';

@Injectable()
export class IntegrationDestinationRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    data: Prisma.IntegrationDestinationCreateInput,
  ): Promise<IntegrationDestination> {
    return this.prisma.integrationDestination.create({ data });
  }

  findById(id: string): Promise<IntegrationDestination | null> {
    return this.prisma.integrationDestination.findUnique({ where: { id } });
  }

  listEnabled(kind?: string): Promise<IntegrationDestination[]> {
    return this.prisma.integrationDestination.findMany({
      where: {
        isEnabled: true,
        kind,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  listEnabledForEvent(eventType: string): Promise<IntegrationDestination[]> {
    return this.prisma.integrationDestination.findMany({
      where: {
        isEnabled: true,
        eventTypes: {
          has: eventType,
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }
}

export { IntegrationDestinationRepository as IntegrationDestinationsRepository };
