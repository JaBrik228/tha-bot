import { Channel } from '../types';

export const PROCESSED_UPDATE_STORE = Symbol('PROCESSED_UPDATE_STORE');

export interface ProcessedUpdateStore {
  createReceived(
    channel: Channel,
    updateId: string,
    payload: Record<string, unknown>,
  ): Promise<boolean>;

  markProcessed(channel: Channel, updateId: string): Promise<void>;

  markFailed(
    channel: Channel,
    updateId: string,
    errorMessage: string,
  ): Promise<void>;
}
