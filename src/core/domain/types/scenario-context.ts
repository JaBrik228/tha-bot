import { Channel } from './channel';
import { Lead } from './lead';

export interface ScenarioContext {
  channel: Channel;
  chatId: string;
  userId: string;
  username?: string;
  correlationId: string;
  now: Date;
  currentState: string;
  lead?: Lead;
  locale?: string;
  state?: Readonly<Record<string, unknown>>;
}
