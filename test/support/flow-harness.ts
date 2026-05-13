import { StaticContentProvider } from '@/content/static-content.provider';
import {
  Channel,
  ConversationInitialState,
  ConversationSnapshot,
  ConversationStore,
  ConversationTransition,
  IncomingEvent,
  Lead,
  LeadDeliveryQueue,
  LeadDraft,
  LeadStore,
  ProcessedUpdateStore,
  ScenarioHandler,
  UiButton,
} from '@/core/domain';
import { ConversationService } from '@/core/flow/conversation.service';
import { FlowEngineService } from '@/core/flow/flow-engine.service';
import { IdempotencyService } from '@/core/flow/idempotency.service';
import { ScenarioRegistry } from '@/core/flow/scenario-registry.service';
import {
  FeedbackLeadFactory,
  LeadsService,
  ReservationLeadFactory,
} from '@/core/leads';
import { AboutHandler } from '@/core/scenarios/about.handler';
import { FeedbackHandler } from '@/core/scenarios/feedback.handler';
import { HookahSliderHandler } from '@/core/scenarios/hookah-slider.handler';
import { LoyaltyCardHandler } from '@/core/scenarios/loyalty-card.handler';
import { MainMenuHandler } from '@/core/scenarios/main-menu.handler';
import { MenuCatalogHandler } from '@/core/scenarios/menu-catalog.handler';
import { ReservationHandler } from '@/core/scenarios/reservation.handler';

type ProcessedStatus = 'received' | 'processed' | 'failed';

export class InMemoryConversationStore implements ConversationStore {
  private readonly conversations = new Map<string, ConversationSnapshot>();

  loadCurrent(
    channel: Channel,
    chatId: string,
    initialState: ConversationInitialState,
  ): Promise<ConversationSnapshot> {
    const id = this.conversationId(channel, chatId);
    const existing = this.conversations.get(id);

    if (existing) {
      return Promise.resolve(copyConversation(existing));
    }

    const conversation: ConversationSnapshot = {
      id,
      channel,
      chatId,
      currentState: initialState.currentState,
      stateData: { ...initialState.stateData },
    };

    this.conversations.set(id, conversation);

    return Promise.resolve(copyConversation(conversation));
  }

  saveTransition(
    conversationId: string,
    transition: ConversationTransition,
  ): Promise<ConversationSnapshot> {
    const existing = this.conversations.get(conversationId);

    if (!existing) {
      return Promise.reject(
        new Error(`Conversation "${conversationId}" does not exist.`),
      );
    }

    const updated: ConversationSnapshot = {
      ...existing,
      currentState: transition.state,
      stateData: { ...(transition.stateData ?? {}) },
    };

    this.conversations.set(conversationId, updated);

    return Promise.resolve(copyConversation(updated));
  }

  get(channel: Channel, chatId: string): ConversationSnapshot | undefined {
    const conversation = this.conversations.get(this.conversationId(channel, chatId));

    return conversation ? copyConversation(conversation) : undefined;
  }

  private conversationId(channel: Channel, chatId: string): string {
    return `${channel}:${chatId}`;
  }
}

export class InMemoryProcessedUpdateStore implements ProcessedUpdateStore {
  private readonly statuses = new Map<string, ProcessedStatus>();
  readonly failedUpdates: Array<{
    channel: Channel;
    updateId: string;
    errorMessage: string;
  }> = [];

  createReceived(
    channel: Channel,
    updateId: string,
    payload: Record<string, unknown>,
  ): Promise<boolean> {
    void payload;

    const key = this.key(channel, updateId);
    const status = this.statuses.get(key);

    if (status === 'received' || status === 'processed') {
      return Promise.resolve(false);
    }

    this.statuses.set(key, 'received');

    return Promise.resolve(true);
  }

  markProcessed(channel: Channel, updateId: string): Promise<void> {
    this.statuses.set(this.key(channel, updateId), 'processed');

    return Promise.resolve();
  }

  markFailed(
    channel: Channel,
    updateId: string,
    errorMessage: string,
  ): Promise<void> {
    this.statuses.set(this.key(channel, updateId), 'failed');
    this.failedUpdates.push({ channel, updateId, errorMessage });

    return Promise.resolve();
  }

  getStatus(channel: Channel, updateId: string): ProcessedStatus | undefined {
    return this.statuses.get(this.key(channel, updateId));
  }

  private key(channel: Channel, updateId: string): string {
    return `${channel}:${updateId}`;
  }
}

export class InMemoryLeadStore implements LeadStore {
  private readonly leads = new Map<string, Lead>();
  private nextId = 1;

  upsertLead(leadDraft: LeadDraft): Promise<Lead> {
    const existingLead = leadDraft.idempotencyKey
      ? this.findByIdempotencyKey(leadDraft.idempotencyKey)
      : undefined;

    if (existingLead) {
      return Promise.resolve(copyLead(existingLead));
    }

    const now = new Date('2026-04-24T12:00:00.000Z');
    const lead: Lead = {
      id: `lead-${this.nextId}`,
      type: leadDraft.type ?? 'reservation',
      status: 'new',
      channel: leadDraft.channel,
      externalUserId: leadDraft.externalUserId,
      idempotencyKey: leadDraft.idempotencyKey,
      name: leadDraft.name,
      phone: leadDraft.phone,
      email: leadDraft.email,
      payload: leadDraft.payload ? { ...leadDraft.payload } : undefined,
      metadata: leadDraft.metadata ? { ...leadDraft.metadata } : undefined,
      createdAt: now,
      updatedAt: now,
    };

    this.nextId += 1;
    this.leads.set(lead.id, lead);

    return Promise.resolve(copyLead(lead));
  }

  markLeadQueued(leadId: string): Promise<void> {
    const lead = this.leads.get(leadId);

    if (lead) {
      this.leads.set(leadId, {
        ...lead,
        status: 'queued',
        updatedAt: new Date('2026-04-24T12:00:01.000Z'),
      });
    }

    return Promise.resolve();
  }

  findLeadByExternalUser(
    channel: Channel,
    externalUserId: string,
  ): Promise<Lead | null> {
    const lead = this.allLeads()
      .reverse()
      .find(
        (candidate) =>
          candidate.channel === channel &&
          candidate.externalUserId === externalUserId,
      );

    return Promise.resolve(lead ? copyLead(lead) : null);
  }

  allLeads(): Lead[] {
    return Array.from(this.leads.values()).map(copyLead);
  }

  private findByIdempotencyKey(idempotencyKey: string): Lead | undefined {
    return Array.from(this.leads.values()).find(
      (lead) => lead.idempotencyKey === idempotencyKey,
    );
  }
}

export class InMemoryLeadDeliveryQueue implements LeadDeliveryQueue {
  readonly enqueuedLeads: Lead[] = [];

  enqueueLeadCreated(lead: Lead): Promise<void> {
    this.enqueuedLeads.push(copyLead(lead));

    return Promise.resolve();
  }
}

export interface FlowTestHarness {
  contentProvider: StaticContentProvider;
  conversationStore: InMemoryConversationStore;
  processedUpdateStore: InMemoryProcessedUpdateStore;
  leadStore: InMemoryLeadStore;
  leadDeliveryQueue: InMemoryLeadDeliveryQueue;
  flowEngine: FlowEngineService;
}

export function createFlowTestHarness(): FlowTestHarness {
  const contentProvider = new StaticContentProvider();
  const conversationStore = new InMemoryConversationStore();
  const processedUpdateStore = new InMemoryProcessedUpdateStore();
  const leadStore = new InMemoryLeadStore();
  const leadDeliveryQueue = new InMemoryLeadDeliveryQueue();
  const leadsService = new LeadsService(leadStore, leadDeliveryQueue);
  const handlers: readonly ScenarioHandler[] = [
    new MainMenuHandler(contentProvider),
    new MenuCatalogHandler(contentProvider),
    new AboutHandler(contentProvider),
    new HookahSliderHandler(contentProvider),
    new LoyaltyCardHandler(contentProvider),
    new ReservationHandler(
      contentProvider,
      leadsService,
      new ReservationLeadFactory(),
    ),
    new FeedbackHandler(contentProvider, leadsService, new FeedbackLeadFactory()),
  ];
  const conversationService = new ConversationService(conversationStore);
  const idempotencyService = new IdempotencyService(processedUpdateStore);
  const scenarioRegistry = new ScenarioRegistry(handlers);
  const flowEngine = new FlowEngineService(
    conversationService,
    scenarioRegistry,
    idempotencyService,
    contentProvider,
  );

  return {
    contentProvider,
    conversationStore,
    processedUpdateStore,
    leadStore,
    leadDeliveryQueue,
    flowEngine,
  };
}

export class FakeChannelClient {
  private sequence = 0;

  constructor(
    private readonly flowEngine: FlowEngineService,
    readonly channel: Channel,
    readonly chatId = `${channel}-chat-1`,
    readonly userId = `${channel}-user-1`,
  ) {}

  sendText(text: string): ReturnType<FlowEngineService['handle']> {
    return this.flowEngine.handle(this.createTextEvent(text));
  }

  press(action: string): ReturnType<FlowEngineService['handle']> {
    return this.flowEngine.handle(this.createCallbackEvent(action));
  }

  createTextEvent(text: string, id = this.nextEventId()): IncomingEvent {
    const command = parseCommand(text);

    return {
      id,
      type: command ? 'message.command' : 'message.text',
      occurredAt: new Date('2026-04-24T12:00:00.000Z'),
      channel: this.channel,
      chatId: this.chatId,
      userId: this.userId,
      text,
      command,
      correlationId: id,
    };
  }

  createCallbackEvent(action: string, id = this.nextEventId()): IncomingEvent {
    return {
      id,
      type: 'button.callback',
      occurredAt: new Date('2026-04-24T12:00:00.000Z'),
      channel: this.channel,
      chatId: this.chatId,
      userId: this.userId,
      text: action,
      payload: {
        action,
        callbackId: `${id}:callback`,
      },
      correlationId: id,
    };
  }

  sendEvent(event: IncomingEvent): ReturnType<FlowEngineService['handle']> {
    return this.flowEngine.handle(event);
  }

  private nextEventId(): string {
    this.sequence += 1;

    return `${this.channel}-event-${this.sequence}`;
  }
}

export function findButton(
  rows: readonly (readonly UiButton[])[] | undefined,
  value: string,
): UiButton | undefined {
  return rows?.flat().find((button) => button.value === value);
}

function parseCommand(text: string): string | undefined {
  const token = text.trim().split(/\s+/)[0];

  if (!token?.startsWith('/')) {
    return undefined;
  }

  return token.slice(1).split('@')[0]?.toLowerCase();
}

function copyConversation(
  conversation: ConversationSnapshot,
): ConversationSnapshot {
  return {
    ...conversation,
    stateData: { ...conversation.stateData },
  };
}

function copyLead(lead: Lead): Lead {
  return {
    ...lead,
    payload: lead.payload ? { ...lead.payload } : undefined,
    metadata: lead.metadata ? { ...lead.metadata } : undefined,
  };
}
