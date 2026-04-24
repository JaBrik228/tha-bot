import { Lead } from '../types';

export interface LeadDraft {
  channel: Lead['channel'];
  externalUserId: string;
  name?: string;
  phone?: string;
  email?: string;
  metadata?: Record<string, unknown>;
}

export interface LeadSink {
  upsertLead(lead: LeadDraft): Promise<Lead>;
  findLeadByExternalUser(
    channel: Lead['channel'],
    externalUserId: string,
  ): Promise<Lead | null>;
}
