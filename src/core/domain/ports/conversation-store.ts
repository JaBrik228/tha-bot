import { Channel, ConversationSnapshot, ConversationTransition } from '../types';

export const CONVERSATION_STORE = Symbol('CONVERSATION_STORE');

export interface ConversationInitialState {
  currentState: string;
  stateData: Readonly<Record<string, unknown>>;
}

export interface ConversationStore {
  loadCurrent(
    channel: Channel,
    chatId: string,
    initialState: ConversationInitialState,
  ): Promise<ConversationSnapshot>;

  saveTransition(
    conversationId: string,
    transition: ConversationTransition,
  ): Promise<ConversationSnapshot>;
}
