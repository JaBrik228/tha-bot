import { LeadType } from '@/core/domain';

export const LEAD_CREATED_EVENT_BY_TYPE: Record<LeadType, LeadCreatedEventType> = {
  reservation: 'reservation_created',
  feedback: 'feedback_created',
  promo: 'promo_created',
};

export type LeadCreatedEventType =
  | 'reservation_created'
  | 'feedback_created'
  | 'promo_created';

export function getLeadCreatedEventType(
  leadType: LeadType,
): LeadCreatedEventType {
  return LEAD_CREATED_EVENT_BY_TYPE[leadType];
}
