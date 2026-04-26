import {
  Channel,
  DeliveryStatus,
  LeadStatus,
  LeadType,
} from '@prisma/client';

import { LeadDispatcherService } from '@/infra/queue/lead-dispatcher.service';
import { NoopLeadSink } from '@/infra/queue/noop-lead-sink';

describe('LeadDispatcher integration with NoopLeadSink', () => {
  it('creates a delivery, invokes the noop sink, and marks the lead sent', async () => {
    const lead = {
      id: 'lead-1',
      type: LeadType.RESERVATION,
      status: LeadStatus.NEW,
      channel: Channel.TELEGRAM,
      externalUserId: 'user-1',
      channelUserId: null,
      conversationId: null,
      idempotencyKey: 'lead-1-key',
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
      name: 'Noop managers',
      kind: 'noop',
      isEnabled: true,
      eventTypes: ['reservation_created'],
      config: {},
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
      findById: jest.fn().mockResolvedValue(lead),
      updateStatus: jest.fn().mockResolvedValue(lead),
    };
    const integrationDestinationRepository = {
      listEnabledForEvent: jest.fn().mockResolvedValue([destination]),
    };
    const leadDeliveriesRepository = {
      listSentDestinationIds: jest.fn().mockResolvedValue(new Set<string>()),
      create: jest.fn().mockResolvedValue(delivery),
      markFailed: jest.fn(),
      markSent: jest.fn().mockResolvedValue({
        ...delivery,
        status: DeliveryStatus.SENT,
      }),
    };
    const noopSink = new NoopLeadSink();
    const leadSinkRegistry = {
      get: jest.fn((kind: string) => (kind === noopSink.kind ? noopSink : undefined)),
    };
    const service = new LeadDispatcherService(
      leadsRepository as never,
      integrationDestinationRepository as never,
      leadDeliveriesRepository as never,
      leadSinkRegistry as never,
    );

    await expect(service.dispatch(lead.id, 1, 'job-1')).resolves.toBeUndefined();

    expect(integrationDestinationRepository.listEnabledForEvent).toHaveBeenCalledWith(
      'reservation_created',
    );
    expect(leadDeliveriesRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        lead: { connect: { id: lead.id } },
        destination: { connect: { id: destination.id } },
        status: DeliveryStatus.PENDING,
        attemptCount: 1,
        requestData: {
          eventType: 'reservation_created',
          destinationKind: 'noop',
          jobId: 'job-1',
        },
      }),
    );
    expect(leadDeliveriesRepository.markSent).toHaveBeenCalledWith(
      delivery.id,
      expect.objectContaining({
        status: 'skipped',
        destinationId: destination.id,
        destinationKind: 'noop',
        correlationId: 'correlation-1',
        responseData: expect.objectContaining({
          sink: 'noop',
          eventType: 'reservation_created',
          leadId: lead.id,
          destinationId: destination.id,
          attempt: 1,
        }),
      }),
    );
    expect(leadDeliveriesRepository.markFailed).not.toHaveBeenCalled();
    expect(leadsRepository.updateStatus).toHaveBeenCalledWith(
      lead.id,
      LeadStatus.SENT,
    );
  });
});
