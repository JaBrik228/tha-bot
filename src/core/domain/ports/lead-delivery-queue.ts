import { Lead } from '../types';

export const LEAD_DELIVERY_QUEUE = Symbol('LEAD_DELIVERY_QUEUE');

export interface LeadDeliveryQueue {
  enqueueLeadCreated(lead: Lead): Promise<void>;
}
