import { Inject, Injectable } from '@nestjs/common';

import { ContentProvider, CONTENT_PROVIDER } from '@/core/domain/ports';
import {
  BotResponse,
  ConversationSnapshot,
  IncomingEvent,
  ScenarioContext,
  UiMessage,
} from '@/core/domain';

import { MAIN_MENU_SCREEN_ID } from './flow.constants';
import { ConversationService } from './conversation.service';
import { IdempotencyService } from './idempotency.service';
import { ScenarioRegistry } from './scenario-registry.service';

@Injectable()
export class FlowEngineService {
  private readonly conversationLocks = new Map<string, Promise<void>>();

  constructor(
    private readonly conversationService: ConversationService,
    private readonly scenarioRegistry: ScenarioRegistry,
    private readonly idempotencyService: IdempotencyService,
    @Inject(CONTENT_PROVIDER)
    private readonly contentProvider: ContentProvider,
  ) {}

  async handle(
    event: IncomingEvent,
    deliverResponse: (response: BotResponse) => Promise<void> = () =>
      Promise.resolve(),
  ): Promise<BotResponse> {
    const shouldProcess = await this.idempotencyService.begin(event);

    if (!shouldProcess) {
      return {
        messages: [],
        metadata: {
          duplicate: true,
        },
      };
    }

    return this.runWithConversationLock(event, () =>
      this.process(event, deliverResponse),
    );
  }

  private async process(
    event: IncomingEvent,
    deliverResponse: (response: BotResponse) => Promise<void>,
  ): Promise<BotResponse> {
    let finalized = false;

    try {
      const conversation = await this.conversationService.loadCurrent(event);
      const context = this.buildContext(event, conversation);
      const handler = await this.scenarioRegistry.resolve(event, context);

      if (!handler) {
        const response = await this.buildFallbackResponse();
        await this.idempotencyService.markProcessed(event);
        finalized = true;
        await deliverResponse(response);

        return response;
      }

      const result = await handler.handle(event, context);
      await this.conversationService.saveTransition(
        conversation.id,
        result.transition,
      );
      await this.idempotencyService.markProcessed(event);
      finalized = true;
      await deliverResponse(result.response);

      return result.response;
    } catch (error) {
      if (!finalized) {
        await this.idempotencyService.markFailed(event, error);
      }

      throw error;
    }
  }

  private async runWithConversationLock<T>(
    event: IncomingEvent,
    callback: () => Promise<T>,
  ): Promise<T> {
    const key = `${event.channel}:${event.chatId}`;
    const previous = this.conversationLocks.get(key) ?? Promise.resolve();
    let release = (): void => undefined;
    const current = new Promise<void>((resolve) => {
      release = resolve;
    });
    const next = previous.catch(() => undefined).then(() => current);

    this.conversationLocks.set(key, next);
    await previous.catch(() => undefined);

    try {
      return await callback();
    } finally {
      release();

      if (this.conversationLocks.get(key) === next) {
        this.conversationLocks.delete(key);
      }
    }
  }

  private buildContext(
    event: IncomingEvent,
    conversation: ConversationSnapshot,
  ): ScenarioContext {
    return {
      channel: event.channel,
      chatId: event.chatId,
      userId: event.userId,
      username: event.username,
      correlationId: event.correlationId ?? event.id,
      now: event.occurredAt,
      currentState: conversation.currentState,
      state: conversation.stateData,
    };
  }

  private async buildFallbackResponse(): Promise<BotResponse> {
    const screen = await this.contentProvider.getScreen(MAIN_MENU_SCREEN_ID);
    const message: UiMessage = {
      kind: 'text',
      text: 'Не удалось распознать запрос. Выберите действие из меню.',
      buttons: screen.message.buttons,
      metadata: {
        fallback: true,
      },
    };

    return {
      messages: [message],
    };
  }
}
