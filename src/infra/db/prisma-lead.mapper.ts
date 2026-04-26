import {
  Lead as PrismaLead,
  LeadStatus as PrismaLeadStatus,
  LeadType as PrismaLeadType,
} from '@prisma/client';

import { isRecord } from '@/common/type-guards';
import { Lead, LeadDraft, LeadStatus, LeadType } from '@/core/domain';

import { toCoreChannel } from './prisma-channel.mapper';

type PersistableLeadType = NonNullable<LeadDraft['type']>;

const CORE_TO_PRISMA_LEAD_TYPE: Record<PersistableLeadType, PrismaLeadType> = {
  reservation: PrismaLeadType.RESERVATION,
  feedback: PrismaLeadType.FEEDBACK,
  promo: PrismaLeadType.PROMO,
};

const PRISMA_TO_CORE_LEAD_TYPE: Record<PrismaLeadType, LeadType> = {
  [PrismaLeadType.RESERVATION]: 'reservation',
  [PrismaLeadType.FEEDBACK]: 'feedback',
  [PrismaLeadType.PROMO]: 'promo',
};

const PRISMA_TO_CORE_LEAD_STATUS: Record<PrismaLeadStatus, LeadStatus> = {
  [PrismaLeadStatus.NEW]: 'new',
  [PrismaLeadStatus.QUEUED]: 'queued',
  [PrismaLeadStatus.SENT]: 'sent',
  [PrismaLeadStatus.FAILED]: 'failed',
  [PrismaLeadStatus.CLOSED]: 'closed',
};

export function toPrismaLeadType(type: LeadDraft['type']): PrismaLeadType {
  return CORE_TO_PRISMA_LEAD_TYPE[type ?? 'reservation'];
}

export function toDomainLead(lead: PrismaLead): Lead {
  const customerData = isRecord(lead.customerData) ? lead.customerData : {};

  return {
    id: lead.id,
    type: PRISMA_TO_CORE_LEAD_TYPE[lead.type],
    status: PRISMA_TO_CORE_LEAD_STATUS[lead.status],
    channel: toCoreChannel(lead.channel),
    externalUserId: lead.externalUserId,
    idempotencyKey: lead.idempotencyKey ?? undefined,
    name: getString(customerData.name),
    username: getString(customerData.username),
    phone: getString(customerData.phone),
    email: getString(customerData.email),
    payload: isRecord(lead.payload) ? lead.payload : undefined,
    metadata: isRecord(lead.metadata) ? lead.metadata : undefined,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}

function getString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
