import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';

import {
  LEAD_DELIVERY_JOB_NAME,
  LEAD_DELIVERY_QUEUE_NAME,
  LeadDeliveryJobData,
} from './lead-delivery-queue.constants';
import { LeadDispatcherService } from './lead-dispatcher.service';

@Injectable()
@Processor(LEAD_DELIVERY_QUEUE_NAME)
export class LeadDeliveryJob extends WorkerHost {
  constructor(private readonly leadDispatcherService: LeadDispatcherService) {
    super();
  }

  async process(job: Job<LeadDeliveryJobData>): Promise<void> {
    if (job.name !== LEAD_DELIVERY_JOB_NAME) {
      return;
    }

    await this.leadDispatcherService.dispatch(
      job.data.leadId,
      job.attemptsMade + 1,
      job.id,
    );
  }
}
