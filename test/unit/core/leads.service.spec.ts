import { Logger } from '@nestjs/common';

import { LeadDeliveryQueue, LeadStore } from '@/core/domain';
import { LeadsService } from '@/core/leads';

describe('LeadsService', () => {
  const lead = {
    id: 'lead-1',
    type: 'reservation' as const,
    status: 'new' as const,
    channel: 'telegram' as const,
    externalUserId: 'user-1',
    createdAt: new Date('2026-04-24T12:00:00.000Z'),
    updatedAt: new Date('2026-04-24T12:00:00.000Z'),
  };

  const leadStore: jest.Mocked<LeadStore> = {
    upsertLead: jest.fn(),
    markLeadQueued: jest.fn(),
    findLeadByExternalUser: jest.fn(),
  };
  const leadDeliveryQueue: jest.Mocked<LeadDeliveryQueue> = {
    enqueueLeadCreated: jest.fn(),
  };
  let loggerErrorSpy: jest.SpyInstance;
  const service = new LeadsService(leadStore, leadDeliveryQueue);

  beforeAll(() => {
    loggerErrorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
  });

  afterAll(() => {
    loggerErrorSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    leadStore.upsertLead.mockResolvedValue(lead);
    leadStore.markLeadQueued.mockResolvedValue(undefined);
    leadDeliveryQueue.enqueueLeadCreated.mockResolvedValue(undefined);
  });

  it('saves a new lead and enqueues delivery', async () => {
    await expect(
      service.createLead({
        type: 'reservation',
        channel: 'telegram',
        externalUserId: 'user-1',
      }),
    ).resolves.toBe(lead);

    expect(leadStore.upsertLead.mock.calls).toEqual([
      [
        {
          type: 'reservation',
          channel: 'telegram',
          externalUserId: 'user-1',
        },
      ],
    ]);
    expect(leadDeliveryQueue.enqueueLeadCreated.mock.calls).toEqual([[lead]]);
    expect(leadStore.markLeadQueued.mock.calls).toEqual([[lead.id]]);
  });

  it('does not reject user flow when delivery enqueue fails after save', async () => {
    leadDeliveryQueue.enqueueLeadCreated.mockRejectedValueOnce(
      new Error('redis unavailable'),
    );

    await expect(
      service.createLead({
        type: 'reservation',
        channel: 'telegram',
        externalUserId: 'user-1',
      }),
    ).resolves.toBe(lead);
    expect(leadStore.markLeadQueued.mock.calls).toHaveLength(0);
  });

  it('does not enqueue delivery again for an already queued idempotent lead', async () => {
    const queuedLead = {
      ...lead,
      status: 'queued' as const,
      idempotencyKey: 'telegram:chat-1:corr-1:reservation',
    };

    leadStore.upsertLead.mockResolvedValueOnce(queuedLead);

    await expect(
      service.createLead({
        type: 'reservation',
        channel: 'telegram',
        externalUserId: 'user-1',
        idempotencyKey: queuedLead.idempotencyKey,
      }),
    ).resolves.toBe(queuedLead);

    expect(leadDeliveryQueue.enqueueLeadCreated.mock.calls).toHaveLength(0);
    expect(leadStore.markLeadQueued.mock.calls).toHaveLength(0);
  });
});
