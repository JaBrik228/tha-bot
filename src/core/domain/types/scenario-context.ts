import { Channel } from './channel';
import { Lead } from './lead';

export interface ScenarioContext {
  channel: Channel;
  chatId: string;
  userId: string;
  correlationId: string;
  now: Date;
  lead?: Lead;
  locale?: string;
  state?: Readonly<Record<string, unknown>>;
}
