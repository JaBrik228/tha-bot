import { Channel } from './channel';

export interface ConversationSnapshot {
  id: string;
  channel: Channel;
  chatId: string;
  currentState: string;
  stateData: Readonly<Record<string, unknown>>;
}

export interface ConversationTransition {
  state: string;
  stateData?: Readonly<Record<string, unknown>>;
}
