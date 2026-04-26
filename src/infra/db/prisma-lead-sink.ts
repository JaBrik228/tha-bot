import { Injectable } from '@nestjs/common';
import {
  LeadStatus as PrismaLeadStatus,
  Prisma,
} from '@prisma/client';

import { Lead, LeadDraft, LeadStore } from '@/core/domain';

import { toPrismaChannel } from './prisma-channel.mapper';
import { toDomainLead, toPrismaLeadType } from './prisma-lead.mapper';
import { LeadsRepository } from './repositories';

@Injectable()
export class PrismaLeadSink implements LeadStore {
  constructor(private readonly leadsRepository: LeadsRepository) {}

  async upsertLead(lead: LeadDraft): Promise<Lead> {
    const existingLead = lead.idempotencyKey
      ? await this.leadsRepository.findByIdempotencyKey(lead.idempotencyKey)
      : null;

    if (existingLead) {
      return toDomainLead(existingLead);
    }

    try {
      const created = await this.leadsRepository.create({
        type: toPrismaLeadType(lead.type),
        status: PrismaLeadStatus.NEW,
        channel: toPrismaChannel(lead.channel),
        externalUserId: lead.externalUserId,
        idempotencyKey: lead.idempotencyKey,
        payload: (lead.payload ?? {}) as Prisma.InputJsonObject,
        customerData: this.toCustomerData(lead),
        metadata: lead.metadata as Prisma.InputJsonObject | undefined,
      });

      return toDomainLead(created);
    } catch (error) {
      if (
        lead.idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const racedLead = await this.leadsRepository.findByIdempotencyKey(
          lead.idempotencyKey,
        );

        if (racedLead) {
          return toDomainLead(racedLead);
        }
      }

      throw error;
    }
  }

  async markLeadQueued(leadId: string): Promise<void> {
    await this.leadsRepository.updateStatus(leadId, PrismaLeadStatus.QUEUED);
  }

  async findLeadByExternalUser(
    channel: Lead['channel'],
    externalUserId: string,
  ): Promise<Lead | null> {
    const lead = await this.leadsRepository.findFirstByExternalUser(
      toPrismaChannel(channel),
      externalUserId,
    );

    return lead ? toDomainLead(lead) : null;
  }

  private toCustomerData(
    lead: LeadDraft,
  ): Prisma.InputJsonObject | undefined {
    const customerData: Record<string, string> = {};

    if (lead.name) {
      customerData.name = lead.name;
    }

    if (lead.username) {
      customerData.username = lead.username;
    }

    if (lead.phone) {
      customerData.phone = lead.phone;
    }

    if (lead.email) {
      customerData.email = lead.email;
    }

    return Object.keys(customerData).length > 0 ? customerData : undefined;
  }
}
