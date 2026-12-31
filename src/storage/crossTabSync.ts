import { logger } from '../utils/logger';

export interface CrossTabEvent {
  type: 'doc-updated' | 'doc-deleted';
  docId: string;
  updatedAt: number;
  tabId: string;
}

export interface CrossTabSync {
  tabId: string;
  notifyUpdated: (docId: string, updatedAt: number) => void;
  notifyDeleted: (docId: string) => void;
  subscribe: (handler: (event: CrossTabEvent) => void) => () => void;
  close: () => void;
}

export function createCrossTabSync(channelName = 'babel-docs-sync'): CrossTabSync {
  const tabId = crypto.randomUUID();
  const hasBroadcastChannel = typeof BroadcastChannel !== 'undefined';
  const channel = hasBroadcastChannel ? new BroadcastChannel(channelName) : null;

  const post = (event: CrossTabEvent): void => {
    if (!channel) return;
    try {
      channel.postMessage(event);
    } catch (error) {
      logger.warn('Failed to broadcast cross-tab sync event', { error });
    }
  };

  return {
    tabId,

    notifyUpdated(docId: string, updatedAt: number): void {
      post({ type: 'doc-updated', docId, updatedAt, tabId });
    },

    notifyDeleted(docId: string): void {
      post({ type: 'doc-deleted', docId, updatedAt: Date.now(), tabId });
    },

    subscribe(handler: (event: CrossTabEvent) => void): () => void {
      if (!channel) return () => {};
      const listener = (message: MessageEvent<unknown>) => {
        const data = message.data;
        if (
          typeof data === 'object' &&
          data !== null &&
          'type' in data &&
          'docId' in data &&
          'tabId' in data &&
          'updatedAt' in data &&
          data.tabId !== tabId
        ) {
          handler(data as CrossTabEvent);
        }
      };
      channel.addEventListener('message', listener);
      return () => channel.removeEventListener('message', listener);
    },

    close(): void {
      channel?.close();
    },
  };
}
