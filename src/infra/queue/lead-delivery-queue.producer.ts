import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';

import { Lead, LeadDeliveryQueue } from '@/core/domain';

import {
  LEAD_DELIVERY_JOB_NAME,
  LEAD_DELIVERY_QUEUE_NAME,
  LeadDeliveryJobData,
} from './lead-delivery-queue.constants';

@Injectable()
export class BullMqLeadDeliveryQueue implements LeadDeliveryQueue {
  constructor(
    @InjectQueue(LEAD_DELIVERY_QUEUE_NAME)
    private readonly queue: Queue<LeadDeliveryJobData>,
  ) {}

  async enqueueLeadCreated(lead: Lead): Promise<void> {
    await this.queue.add(
      LEAD_DELIVERY_JOB_NAME,
      { leadId: lead.id },
      {
        jobId: `lead-delivery-${lead.id}`,
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 5_000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    );
  }
}
