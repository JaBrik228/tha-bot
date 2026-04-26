import { Logger } from '@nestjs/common';
import {
  Channel,
  DeliveryStatus,
  LeadStatus,
  LeadType,
} from '@prisma/client';

import { LeadDispatcherService } from '@/infra/queue/lead-dispatcher.service';

describe('LeadDispatcherService', () => {
  const lead = {
    id: 'lead-1',
    type: LeadType.RESERVATION,
    status: LeadStatus.NEW,
    channel: Channel.TELEGRAM,
    externalUserId: 'user-1',
    channelUserId: null,
    conversationId: null,
    payload: {
      dateTimeRaw: 'tomorrow 19:00',
      guestCount: 2,
    },
    customerData: {
      phone: '+15551234567',
    },
    metadata: {
      correlationId: 'correlation-1',
    },
    createdAt: new Date('2026-04-24T12:00:00.000Z'),
    updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    closedAt: null,
  };
  const destination = {
    id: 'destination-1',
    name: 'Managers',
    kind: 'webhook',
    isEnabled: true,
    eventTypes: ['reservation_created'],
    config: {
      url: 'https://example.test/leads',
    },
    metadata: null,
    createdAt: new Date('2026-04-24T12:00:00.000Z'),
    updatedAt: new Date('2026-04-24T12:00:00.000Z'),
  };
  const delivery = {
    id: 'delivery-1',
    leadId: lead.id,
    destinationId: destination.id,
    status: DeliveryStatus.PENDING,
    attemptCount: 1,
    requestData: null,
    responseData: null,
    errorCode: null,
    errorMessage: null,
    createdAt: new Date('2026-04-24T12:00:00.000Z'),
    updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    sentAt: null,
  };

  const leadsRepository = {
    findById: jest.fn(),
    updateStatus: jest.fn(),
  };
  const integrationDestinationRepository = {
    listEnabledForEvent: jest.fn(),
  };
  const leadDeliveriesRepository = {
    listSentDestinationIds: jest.fn(),
    create: jest.fn(),
    markFailed: jest.fn(),
    markSent: jest.fn(),
  };
  const sink = {
    kind: 'webhook',
    deliver: jest.fn(),
  };
  const leadSinkRegistry = {
    get: jest.fn(),
  };
  let loggerErrorSpy: jest.SpyInstance;
  let service: LeadDispatcherService;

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

    leadsRepository.findById.mockResolvedValue(lead);
    leadsRepository.updateStatus.mockResolvedValue(lead);
    integrationDestinationRepository.listEnabledForEvent.mockResolvedValue([
      destination,
    ]);
    leadDeliveriesRepository.listSentDestinationIds.mockResolvedValue(new Set());
    leadDeliveriesRepository.create.mockResolvedValue(delivery);
    leadDeliveriesRepository.markFailed.mockResolvedValue(delivery);
    leadSinkRegistry.get.mockReturnValue(sink);

    service = new LeadDispatcherService(
      leadsRepository as never,
      integrationDestinationRepository as never,
      leadDeliveriesRepository as never,
      leadSinkRegistry as never,
    );
  });

  it('marks failed sink results and throws so the queue retries', async () => {
    sink.deliver.mockResolvedValue({
      destinationId: destination.id,
      destinationKind: destination.kind,
      status: 'failed',
      messageIds: [],
      error: {
        code: 'WEBHOOK_HTTP_ERROR',
        message: 'Webhook returned HTTP 500.',
      },
      deliveredAt: new Date('2026-04-24T12:01:00.000Z'),
    });

    await expect(service.dispatch(lead.id, 1, 'job-1')).rejects.toThrow(
      'Lead lead-1 delivery failed for 1 sink(s)',
    );

    expect(sink.deliver).toHaveBeenCalledWith(
      expect.objectContaining({
        id: lead.id,
        type: 'reservation',
        payload: lead.payload,
      }),
      expect.objectContaining({
        id: destination.id,
        kind: destination.kind,
        config: destination.config,
      }),
      {
        eventType: 'reservation_created',
        attempt: 1,
        jobId: 'job-1',
      },
    );
    expect(leadDeliveriesRepository.markFailed).toHaveBeenCalledWith(
      delivery.id,
      expect.objectContaining({
        code: 'WEBHOOK_HTTP_ERROR',
        message: 'Webhook returned HTTP 500.',
      }),
    );
    expect(leadsRepository.updateStatus).toHaveBeenCalledWith(
      lead.id,
      LeadStatus.FAILED,
    );
    expect(loggerErrorSpy).toHaveBeenCalled();
  });

  it('marks a lead failed when no enabled destination matches its event', async () => {
    integrationDestinationRepository.listEnabledForEvent.mockResolvedValueOnce([]);

    await expect(service.dispatch(lead.id, 1, 'job-1')).resolves.toBeUndefined();

    expect(leadDeliveriesRepository.create).not.toHaveBeenCalled();
    expect(sink.deliver).not.toHaveBeenCalled();
    expect(leadsRepository.updateStatus).toHaveBeenCalledWith(
      lead.id,
      LeadStatus.FAILED,
    );
    expect(loggerErrorSpy).toHaveBeenCalled();
  });
});
