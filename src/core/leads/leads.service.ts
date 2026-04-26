import { Inject, Injectable, Logger } from '@nestjs/common';

import {
  LEAD_DELIVERY_QUEUE,
  LEAD_STORE,
  Lead,
  LeadDeliveryQueue,
  LeadDraft,
  LeadStore,
} from '@/core/domain';

@Injectable()
export class LeadsService {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    @Inject(LEAD_STORE)
    private readonly leadStore: LeadStore,
    @Inject(LEAD_DELIVERY_QUEUE)
    private readonly leadDeliveryQueue: LeadDeliveryQueue,
  ) {}

  async createLead(leadDraft: LeadDraft): Promise<Lead> {
    const lead = await this.leadStore.upsertLead(leadDraft);

    if (lead.status !== 'new') {
      return lead;
    }

    try {
      await this.leadDeliveryQueue.enqueueLeadCreated(lead);
      await this.leadStore.markLeadQueued(lead.id);
    } catch (error) {
      this.logger.error(
        `Lead ${lead.id} was saved but delivery queueing failed`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return lead;
  }

  findLeadByExternalUser(
    channel: Lead['channel'],
    externalUserId: string,
  ): Promise<Lead | null> {
    return this.leadStore.findLeadByExternalUser(channel, externalUserId);
  }
}
