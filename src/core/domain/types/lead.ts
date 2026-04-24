import { Channel } from './channel';

export interface Lead {
  id: string;
  channel: Channel;
  externalUserId: string;
  name?: string;
  phone?: string;
  email?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
