import {
  Channel,
  DeliveryStatus,
  LeadStatus,
  LeadType,
} from '@prisma/client';

import { isRecord } from '@/common/type-guards';
import {
  IntegrationDestinationRepository,
  LeadDeliveriesRepository,
  LeadsRepository,
} from '@/infra/db/repositories';
import { LeadDispatcherService } from '@/infra/queue/lead-dispatcher.service';
import { LeadSinkRegistry } from '@/infra/queue/lead-sink.registry';
import { NoopLeadSink } from '@/infra/queue/noop-lead-sink';

describe('LeadDispatcher integration with NoopLeadSink', () => {
  it('creates a delivery, invokes the noop sink, and marks the lead sent', async () => {
    const lead: NonNullable<Awaited<ReturnType<LeadsRepository['findById']>>> = {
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
    const destination: Awaited<
      ReturnType<IntegrationDestinationRepository['listEnabledForEvent']>
    >[number] = {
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
    const delivery: Awaited<
      ReturnType<LeadDeliveriesRepository['create']>
    > = {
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
    const findByIdMock: jest.MockedFunction<LeadsRepository['findById']> =
      jest.fn().mockResolvedValue(lead);
    const updateStatusMock: jest.MockedFunction<LeadsRepository['updateStatus']> =
      jest.fn().mockResolvedValue(lead);
    const leadsRepository: Pick<LeadsRepository, 'findById' | 'updateStatus'> = {
      findById: findByIdMock,
      updateStatus: updateStatusMock,
    };
    const listEnabledForEventMock: jest.MockedFunction<
      IntegrationDestinationRepository['listEnabledForEvent']
    > = jest.fn().mockResolvedValue([destination]);
    const integrationDestinationRepository: Pick<
      IntegrationDestinationRepository,
      'listEnabledForEvent'
    > = {
      listEnabledForEvent: listEnabledForEventMock,
    };
    const listSentDestinationIdsMock: jest.MockedFunction<
      LeadDeliveriesRepository['listSentDestinationIds']
    > = jest.fn().mockResolvedValue(new Set<string>());
    const createDeliveryMock: jest.MockedFunction<
      LeadDeliveriesRepository['create']
    > = jest.fn().mockResolvedValue(delivery);
    const markFailedMock: jest.MockedFunction<
      LeadDeliveriesRepository['markFailed']
    > = jest.fn();
    const markSentMock: jest.MockedFunction<
      LeadDeliveriesRepository['markSent']
    > = jest.fn().mockResolvedValue({
        ...delivery,
        status: DeliveryStatus.SENT,
      });
    const leadDeliveriesRepository: Pick<
      LeadDeliveriesRepository,
      'listSentDestinationIds' | 'create' | 'markFailed' | 'markSent'
    > = {
      listSentDestinationIds: listSentDestinationIdsMock,
      create: createDeliveryMock,
      markFailed: markFailedMock,
      markSent: markSentMock,
    };
    const noopSink = new NoopLeadSink();
    const getSinkMock: jest.MockedFunction<LeadSinkRegistry['get']> = jest.fn(
      (kind: string) => (kind === noopSink.kind ? noopSink : undefined),
    );
    const leadSinkRegistry: Pick<LeadSinkRegistry, 'get'> = {
      get: getSinkMock,
    };
    const service = new LeadDispatcherService(
      leadsRepository as never,
      integrationDestinationRepository as never,
      leadDeliveriesRepository as never,
      leadSinkRegistry as never,
    );

    await expect(service.dispatch(lead.id, 1, 'job-1')).resolves.toBeUndefined();

    expect(listEnabledForEventMock).toHaveBeenCalledWith('reservation_created');
    expect(createDeliveryMock).toHaveBeenCalledWith(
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
    expect(markSentMock).toHaveBeenCalled();

    const markSentCall = markSentMock.mock.calls[0];

    expect(markSentCall).toBeDefined();

    const [, markSentPayload] = markSentCall ?? [];

    expect(markSentCall?.[0]).toBe(delivery.id);
    expect(isRecord(markSentPayload)).toBe(true);

    if (!isRecord(markSentPayload)) {
      throw new Error('Expected markSent payload to be an object.');
    }

    expect(markSentPayload).toMatchObject({
      status: 'skipped',
      destinationId: destination.id,
      destinationKind: 'noop',
      correlationId: 'correlation-1',
      responseData: {
        sink: 'noop',
        eventType: 'reservation_created',
        leadId: lead.id,
        destinationId: destination.id,
        attempt: 1,
      },
    });
    expect(markFailedMock).not.toHaveBeenCalled();
    expect(updateStatusMock).toHaveBeenCalledWith(lead.id, LeadStatus.SENT);
  });
});
