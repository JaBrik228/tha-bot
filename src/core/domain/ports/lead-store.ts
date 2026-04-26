import { Lead } from '../types';

export const LEAD_STORE = Symbol('LEAD_STORE');

export interface LeadDraft {
  type?: Lead['type'];
  channel: Lead['channel'];
  externalUserId: string;
  idempotencyKey?: string;
  name?: string;
  username?: string;
  phone?: string;
  email?: string;
  payload?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface LeadStore {
  upsertLead(lead: LeadDraft): Promise<Lead>;
  markLeadQueued(leadId: string): Promise<void>;
  findLeadByExternalUser(
    channel: Lead['channel'],
    externalUserId: string,
  ): Promise<Lead | null>;
}
