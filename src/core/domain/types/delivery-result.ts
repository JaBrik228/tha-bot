import { Channel } from './channel';

export const DELIVERY_STATUSES = ['sent', 'skipped', 'failed'] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export interface DeliveryResult {
  channel?: Channel;
  chatId?: string;
  destinationId?: string;
  destinationKind?: string;
  status: DeliveryStatus;
  messageIds: string[];
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  responseData?: Record<string, unknown>;
  deliveredAt: Date;
  correlationId?: string;
}
