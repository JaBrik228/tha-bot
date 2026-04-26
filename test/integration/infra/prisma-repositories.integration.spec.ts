import 'dotenv/config';

import {
  DeliveryStatus,
  LeadStatus,
  LeadType,
  ProcessedUpdateStatus,
} from '@prisma/client';

import { LeadDraft } from '@/core/domain';
import { PrismaLeadSink } from '@/infra/db/prisma-lead-sink';
import { PrismaService } from '@/infra/db/prisma.service';
import {
  ConversationsRepository,
  IntegrationDestinationRepository,
  LeadDeliveriesRepository,
  LeadsRepository,
  ProcessedUpdatesRepository,
} from '@/infra/db/repositories';

const describeIfDatabaseConfigured = process.env.DATABASE_URL
  ? describe
  : describe.skip;

describeIfDatabaseConfigured('Prisma repositories integration', () => {
  const prisma = new PrismaService();
  const prefix = `jest-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const conversationsRepository = new ConversationsRepository(prisma);
  const leadsRepository = new LeadsRepository(prisma);
  const leadSink = new PrismaLeadSink(leadsRepository);
  const integrationDestinationRepository = new IntegrationDestinationRepository(
    prisma,
  );
  const leadDeliveriesRepository = new LeadDeliveriesRepository(prisma);
  const processedUpdatesRepository = new ProcessedUpdatesRepository(prisma);

  beforeAll(async () => {
    await prisma.$connect();
    await cleanup();
  });

  afterEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('loads and persists conversation transitions by channel chat', async () => {
    const chatId = `${prefix}-conversation-chat`;
    const loaded = await conversationsRepository.loadCurrent('telegram', chatId, {
      currentState: 'idle',
      stateData: {},
    });

    expect(loaded).toMatchObject({
      channel: 'telegram',
      chatId,
      currentState: 'idle',
      stateData: {},
    });

    const loadedAgain = await conversationsRepository.loadCurrent(
      'telegram',
      chatId,
      {
        currentState: 'ignored',
        stateData: { ignored: true },
      },
    );

    expect(loadedAgain.id).toBe(loaded.id);
    expect(loadedAgain.currentState).toBe('idle');

    const updated = await conversationsRepository.saveTransition(loaded.id, {
      state: 'reservation.await_guest_count',
      stateData: {
        dateTimeRaw: 'May 1 at 20:00',
      },
    });

    expect(updated).toMatchObject({
      currentState: 'reservation.await_guest_count',
      stateData: {
        dateTimeRaw: 'May 1 at 20:00',
      },
    });
  });

  it('upserts leads by idempotency key and maps queued state back to core', async () => {
    const draft: LeadDraft = {
      type: 'reservation',
      channel: 'telegram',
      externalUserId: `${prefix}-lead-user`,
      idempotencyKey: `${prefix}-reservation-key`,
      phone: '+79991112233',
      payload: {
        dateTimeRaw: 'May 1 at 20:00',
        guestCount: 2,
      },
      metadata: {
        scenario: 'reservation',
      },
    };

    const created = await leadSink.upsertLead(draft);
    const duplicate = await leadSink.upsertLead({
      ...draft,
      payload: {
        changed: true,
      },
    });

    expect(duplicate.id).toBe(created.id);
    expect(duplicate.payload).toEqual(draft.payload);

    await leadSink.markLeadQueued(created.id);

    const queued = await leadsRepository.findById(created.id);
    const foundByUser = await leadSink.findLeadByExternalUser(
      'telegram',
      draft.externalUserId,
    );

    expect(queued?.status).toBe(LeadStatus.QUEUED);
    expect(foundByUser).toMatchObject({
      id: created.id,
      status: 'queued',
      phone: '+79991112233',
    });
  });

  it('lists enabled destinations and sent delivery destination ids', async () => {
    const lead = await leadsRepository.create({
      type: LeadType.FEEDBACK,
      status: LeadStatus.NEW,
      channel: 'MAX',
      externalUserId: `${prefix}-delivery-user`,
      payload: {
        feedbackText: 'Great service.',
      },
    });
    const destination = await integrationDestinationRepository.create({
      name: `${prefix}-noop-destination`,
      kind: 'noop',
      isEnabled: true,
      eventTypes: ['feedback_created'],
      config: {},
    });
    const ignoredDestination = await integrationDestinationRepository.create({
      name: `${prefix}-disabled-destination`,
      kind: 'noop',
      isEnabled: false,
      eventTypes: ['feedback_created'],
      config: {},
    });
    const delivery = await leadDeliveriesRepository.create({
      lead: { connect: { id: lead.id } },
      destination: { connect: { id: destination.id } },
      status: DeliveryStatus.PENDING,
      attemptCount: 1,
    });

    const destinations =
      await integrationDestinationRepository.listEnabledForEvent(
        'feedback_created',
      );

    expect(destinations.map((item) => item.id)).toContain(destination.id);
    expect(destinations.map((item) => item.id)).not.toContain(
      ignoredDestination.id,
    );

    await leadDeliveriesRepository.markSent(delivery.id, {
      status: 'skipped',
    });

    await expect(
      leadDeliveriesRepository.listSentDestinationIds(lead.id),
    ).resolves.toEqual(new Set([destination.id]));
  });

  it('claims each processed update once and records processed status', async () => {
    const updateId = `${prefix}-update-1`;
    const firstClaim = await processedUpdatesRepository.createReceived(
      'telegram',
      updateId,
      { text: '/start' },
    );
    const duplicateClaim = await processedUpdatesRepository.createReceived(
      'telegram',
      updateId,
      { text: '/start' },
    );

    expect(firstClaim).toBe(true);
    expect(duplicateClaim).toBe(false);

    await processedUpdatesRepository.markProcessed('telegram', updateId);

    const processed = await processedUpdatesRepository.findByUpdate(
      'telegram',
      updateId,
    );

    expect(processed).toMatchObject({
      status: ProcessedUpdateStatus.PROCESSED,
    });
  });

  async function cleanup(): Promise<void> {
    const [leads, destinations] = await Promise.all([
      prisma.lead.findMany({
        where: {
          externalUserId: {
            startsWith: prefix,
          },
        },
        select: {
          id: true,
        },
      }),
      prisma.integrationDestination.findMany({
        where: {
          name: {
            startsWith: prefix,
          },
        },
        select: {
          id: true,
        },
      }),
    ]);
    const leadIds = leads.map((lead) => lead.id);
    const destinationIds = destinations.map((destination) => destination.id);

    await prisma.leadDelivery.deleteMany({
      where: {
        OR: [
          {
            leadId: {
              in: leadIds,
            },
          },
          {
            destinationId: {
              in: destinationIds,
            },
          },
        ],
      },
    });
    await prisma.lead.deleteMany({
      where: {
        externalUserId: {
          startsWith: prefix,
        },
      },
    });
    await prisma.conversation.deleteMany({
      where: {
        externalChatId: {
          startsWith: prefix,
        },
      },
    });
    await prisma.processedUpdate.deleteMany({
      where: {
        updateId: {
          startsWith: prefix,
        },
      },
    });
    await prisma.integrationDestination.deleteMany({
      where: {
        name: {
          startsWith: prefix,
        },
      },
    });
  }
});
