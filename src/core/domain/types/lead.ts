import { Channel } from './channel';

export type LeadType = 'reservation' | 'feedback' | 'promo';
export type LeadStatus = 'new' | 'queued' | 'sent' | 'failed' | 'closed';

export interface Lead {
  id: string;
  type?: LeadType;
  status?: LeadStatus;
  channel: Channel;
  externalUserId: string;
  idempotencyKey?: string;
  name?: string;
  username?: string;
  phone?: string;
  email?: string;
  payload?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
