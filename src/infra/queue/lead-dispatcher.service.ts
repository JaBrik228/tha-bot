import { Injectable, Logger } from '@nestjs/common';
import {
  DeliveryStatus,
  LeadStatus,
  Prisma,
  IntegrationDestination,
} from '@prisma/client';

import { isRecord } from '@/common/type-guards';
import { DeliveryResult, LeadDestination } from '@/core/domain';
import {
  getLeadCreatedEventType,
  LeadCreatedEventType,
} from '@/core/leads';
import { toDomainLead } from '@/infra/db/prisma-lead.mapper';
import {
  IntegrationDestinationRepository,
  LeadDeliveriesRepository,
  LeadsRepository,
} from '@/infra/db/repositories';

import { LeadSinkRegistry } from './lead-sink.registry';

@Injectable()
export class LeadDispatcherService {
  private readonly logger = new Logger(LeadDispatcherService.name);

  constructor(
    private readonly leadsRepository: LeadsRepository,
    private readonly integrationDestinationRepository: IntegrationDestinationRepository,
    private readonly leadDeliveriesRepository: LeadDeliveriesRepository,
    private readonly leadSinkRegistry: LeadSinkRegistry,
  ) {}

  async dispatch(leadId: string, attempt: number, jobId?: string): Promise<void> {
    const lead = await this.leadsRepository.findById(leadId);

    if (!lead) {
      this.logger.warn(`Lead ${leadId} was not found for delivery`);
      return;
    }

    const coreLead = toDomainLead(lead);
    const eventType = getLeadCreatedEventType(coreLead.type ?? 'reservation');
    const destinations =
      await this.integrationDestinationRepository.listEnabledForEvent(eventType);

    if (destinations.length === 0) {
      this.logger.error(
        `Lead ${lead.id} delivery failed: no enabled destinations for "${eventType}"`,
      );
      await this.leadsRepository.updateStatus(lead.id, LeadStatus.FAILED);
      return;
    }

    const alreadySentDestinationIds =
      await this.leadDeliveriesRepository.listSentDestinationIds(lead.id);
    let failedCount = 0;

    for (const destination of destinations) {
      if (alreadySentDestinationIds.has(destination.id)) {
        continue;
      }

      const delivery = await this.leadDeliveriesRepository.create({
        lead: { connect: { id: lead.id } },
        destination: { connect: { id: destination.id } },
        status: DeliveryStatus.PENDING,
        attemptCount: attempt,
        requestData: this.buildRequestData(eventType, destination.kind, jobId),
      });
      const sink = this.leadSinkRegistry.get(destination.kind);

      if (!sink) {
        failedCount += 1;
        this.logger.error(
          `Lead ${lead.id} delivery failed: no sink registered for "${destination.kind}"`,
        );
        await this.leadDeliveriesRepository.markFailed(delivery.id, {
          code: 'SINK_NOT_FOUND',
          message: `No lead sink is registered for kind "${destination.kind}"`,
        });
        continue;
      }

      try {
        const result = await sink.deliver(coreLead, this.toLeadDestination(destination), {
          eventType,
          attempt,
          jobId,
        });

        if (result.status === 'failed') {
          failedCount += 1;
          this.logger.error(
            `Lead ${lead.id} delivery to destination ${destination.id} failed: ${
              result.error?.message ?? 'Unknown delivery error'
            }`,
          );
          await this.leadDeliveriesRepository.markFailed(delivery.id, {
            code: result.error?.code ?? 'DELIVERY_FAILED',
            message: result.error?.message ?? 'Lead delivery failed',
            responseData: this.toResponseData(result),
          });
          continue;
        }

        await this.leadDeliveriesRepository.markSent(
          delivery.id,
          this.toResponseData(result),
        );
      } catch (error) {
        failedCount += 1;
        this.logger.error(
          `Lead ${lead.id} delivery to destination ${destination.id} failed`,
          error instanceof Error ? error.stack : undefined,
        );
        await this.leadDeliveriesRepository.markFailed(delivery.id, {
          code: 'DELIVERY_FAILED',
          message: getErrorMessage(error),
          responseData: getErrorDetails(error),
        });
      }
    }

    if (failedCount > 0) {
      await this.leadsRepository.updateStatus(lead.id, LeadStatus.FAILED);
      throw new Error(`Lead ${lead.id} delivery failed for ${failedCount} sink(s)`);
    }

    await this.leadsRepository.updateStatus(lead.id, LeadStatus.SENT);
  }

  private buildRequestData(
    eventType: LeadCreatedEventType,
    destinationKind: string,
    jobId?: string,
  ): Prisma.InputJsonObject {
    if (jobId) {
      return {
        eventType,
        destinationKind,
        jobId,
      };
    }

    return {
      eventType,
      destinationKind,
    };
  }

  private toLeadDestination(
    destination: IntegrationDestination,
  ): LeadDestination {
    return {
      id: destination.id,
      kind: destination.kind,
      name: destination.name,
      config: isRecord(destination.config) ? destination.config : {},
      metadata: isRecord(destination.metadata) ? destination.metadata : undefined,
    };
  }

  private toResponseData(result: DeliveryResult): Prisma.InputJsonObject {
    return {
      status: result.status,
      channel: result.channel,
      chatId: result.chatId,
      destinationId: result.destinationId,
      destinationKind: result.destinationKind,
      messageIds: result.messageIds,
      deliveredAt: result.deliveredAt.toISOString(),
      correlationId: result.correlationId,
      error: result.error,
      responseData: result.responseData,
    } as Prisma.InputJsonObject;
  }
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown delivery error';
}

function getErrorDetails(error: unknown): Prisma.InputJsonValue | undefined {
  if (!(error instanceof Error)) {
    return undefined;
  }

  return {
    name: error.name,
    message: error.message,
  };
}
