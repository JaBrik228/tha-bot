import { DeliveryResult, Lead } from '../types';

export interface LeadDestination {
  id: string;
  kind: string;
  name: string;
  config: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface LeadDeliveryContext {
  eventType: string;
  attempt: number;
  jobId?: string;
}

export interface LeadSink {
  readonly kind: string;
  deliver(
    lead: Lead,
    destination: LeadDestination,
    context: LeadDeliveryContext,
  ): Promise<DeliveryResult>;
}
