import { BotResponse } from './bot-response';
import { ConversationTransition } from './conversation';

export interface ScenarioHandleResult {
  response: BotResponse;
  transition: ConversationTransition;
}
