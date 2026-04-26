import { Channel, LeadStatus, LeadType } from '@prisma/client';
import { Logger } from '@nestjs/common';

import { LeadDeliveryRecoveryService } from '@/infra/queue/lead-delivery-recovery.service';

describe('LeadDeliveryRecoveryService', () => {
  const lead = {
    id: 'lead-1',
    type: LeadType.RESERVATION,
    status: LeadStatus.NEW,
    channel: Channel.TELEGRAM,
    externalUserId: 'user-1',
    channelUserId: null,
    conversationId: null,
    idempotencyKey: 'telegram:chat-1:corr-1:reservation',
    payload: {
      dateTimeRaw: 'tomorrow 19:00',
    },
    customerData: null,
    metadata: null,
    createdAt: new Date('2026-04-24T12:00:00.000Z'),
    updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    closedAt: null,
  };
  const leadsRepository = {
    listPendingDelivery: jest.fn(),
    updateStatus: jest.fn(),
  };
  const leadDeliveryQueue = {
    enqueueLeadCreated: jest.fn(),
  };
  let loggerErrorSpy: jest.SpyInstance;
  const service = new LeadDeliveryRecoveryService(
    leadsRepository as never,
    leadDeliveryQueue as never,
  );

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
    leadsRepository.listPendingDelivery.mockResolvedValue([lead]);
    leadsRepository.updateStatus.mockResolvedValue(lead);
    leadDeliveryQueue.enqueueLeadCreated.mockResolvedValue(undefined);
  });

  it('requeues NEW leads and marks them queued', async () => {
    await service.recoverPendingLeads();

    expect(leadDeliveryQueue.enqueueLeadCreated).toHaveBeenCalledWith(
      expect.objectContaining({
        id: lead.id,
        idempotencyKey: lead.idempotencyKey,
        status: 'new',
      }),
    );
    expect(leadsRepository.updateStatus).toHaveBeenCalledWith(
      lead.id,
      LeadStatus.QUEUED,
    );
  });

  it('logs batch-level recovery failures without rejecting', async () => {
    const error = new Error('postgres unavailable');
    leadsRepository.listPendingDelivery.mockRejectedValueOnce(error);

    await expect(service.recoverPendingLeads()).resolves.toBeUndefined();

    expect(leadDeliveryQueue.enqueueLeadCreated).not.toHaveBeenCalled();
    expect(leadsRepository.updateStatus).not.toHaveBeenCalled();
    expect(loggerErrorSpy).toHaveBeenCalledWith(
      'Failed to recover pending lead deliveries',
      error.stack,
    );
  });
});
