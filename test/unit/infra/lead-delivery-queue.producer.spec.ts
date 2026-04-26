import { BullMqLeadDeliveryQueue } from '@/infra/queue/lead-delivery-queue.producer';
import { LEAD_DELIVERY_JOB_NAME } from '@/infra/queue/lead-delivery-queue.constants';

describe('BullMqLeadDeliveryQueue', () => {
  const queue = {
    add: jest.fn(),
  };
  const service = new BullMqLeadDeliveryQueue(queue as never);

  beforeEach(() => {
    jest.clearAllMocks();
    queue.add.mockResolvedValue(undefined);
  });

  it('uses a BullMQ-safe custom job id', async () => {
    await service.enqueueLeadCreated({
      id: 'lead-1',
      type: 'reservation',
      status: 'new',
      channel: 'telegram',
      externalUserId: 'user-1',
      createdAt: new Date('2026-04-24T12:00:00.000Z'),
      updatedAt: new Date('2026-04-24T12:00:00.000Z'),
    });

    expect(queue.add).toHaveBeenCalledWith(
      LEAD_DELIVERY_JOB_NAME,
      { leadId: 'lead-1' },
      expect.objectContaining({
        jobId: 'lead-delivery-lead-1',
      }),
    );
  });
});
