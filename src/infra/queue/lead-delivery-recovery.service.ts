import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { LeadStatus } from '@prisma/client';

import { toDomainLead } from '@/infra/db/prisma-lead.mapper';
import { LeadsRepository } from '@/infra/db/repositories';

import { BullMqLeadDeliveryQueue } from './lead-delivery-queue.producer';

const RECOVERY_INTERVAL_MS = 60_000;
const RECOVERY_BATCH_SIZE = 100;

@Injectable()
export class LeadDeliveryRecoveryService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(LeadDeliveryRecoveryService.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly leadsRepository: LeadsRepository,
    private readonly leadDeliveryQueue: BullMqLeadDeliveryQueue,
  ) {}

  onModuleInit(): void {
    void this.recoverPendingLeads();

    this.timer = setInterval(
      () => void this.recoverPendingLeads(),
      RECOVERY_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async recoverPendingLeads(): Promise<void> {
    try {
      const leads = await this.leadsRepository.listPendingDelivery(
        RECOVERY_BATCH_SIZE,
      );

      for (const lead of leads) {
        try {
          await this.leadDeliveryQueue.enqueueLeadCreated(toDomainLead(lead));
          await this.leadsRepository.updateStatus(lead.id, LeadStatus.QUEUED);
        } catch (error) {
          this.logger.error(
            `Failed to recover lead ${lead.id} delivery queueing`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        'Failed to recover pending lead deliveries',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
