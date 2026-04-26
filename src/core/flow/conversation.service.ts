import { Inject, Injectable } from '@nestjs/common';

import {
  CONVERSATION_STORE,
  ConversationSnapshot,
  ConversationStore,
  ConversationTransition,
  IncomingEvent,
} from '@/core/domain';

import { IDLE_CONVERSATION_STATE } from './flow.constants';

@Injectable()
export class ConversationService {
  constructor(
    @Inject(CONVERSATION_STORE)
    private readonly conversationStore: ConversationStore,
  ) {}

  loadCurrent(event: IncomingEvent): Promise<ConversationSnapshot> {
    return this.conversationStore.loadCurrent(
      event.channel,
      event.chatId,
      {
        currentState: IDLE_CONVERSATION_STATE,
        stateData: {},
      },
    );
  }

  saveTransition(
    conversationId: string,
    transition: ConversationTransition,
  ): Promise<ConversationSnapshot> {
    return this.conversationStore.saveTransition(
      conversationId,
      transition,
    );
  }

  resetToIdle(conversationId: string): Promise<ConversationSnapshot> {
    return this.saveTransition(conversationId, {
      state: IDLE_CONVERSATION_STATE,
      stateData: {},
    });
  }
}
