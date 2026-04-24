import { Channel } from '../types';

export interface ContentLookup {
  key: string;
  locale?: string;
  channel?: Channel;
  params?: Record<string, string | number | boolean | Date>;
}

export interface ContentProvider {
  getText(lookup: ContentLookup): Promise<string>;
}
