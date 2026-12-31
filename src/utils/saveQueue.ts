export interface SaveQueue<T> {
  enqueue: (item: T) => void;
  flush: () => Promise<void>;
  hasPending: () => boolean;
}

export function createSaveQueue<T>(saveFn: (item: T) => Promise<void>): SaveQueue<T> {
  let pendingItem: T | undefined;
  let hasQueued = false;
  let inFlight: Promise<void> | null = null;
  let lastError: unknown = null;

  const drain = async (): Promise<void> => {
    while (hasQueued) {
      const next = pendingItem as T;
      pendingItem = undefined;
      hasQueued = false;
      try {
        await saveFn(next);
        lastError = null;
      } catch (error) {
        lastError = error;
        // Stop draining further automatically until next enqueue/flush retries
        break;
      }
    }
    inFlight = null;
  };

  const ensureRunning = (): Promise<void> => {
    if (!inFlight) {
      inFlight = drain();
    }
    return inFlight;
  };

  return {
    enqueue(item: T): void {
      pendingItem = item;
      hasQueued = true;
      lastError = null;
      void ensureRunning();
    },

    async flush(): Promise<void> {
      while (inFlight || hasQueued) {
        await ensureRunning();
        if (lastError !== null) {
          const err = lastError;
          lastError = null;
          throw err;
        }
      }
      if (lastError !== null) {
        const err = lastError;
        lastError = null;
        throw err;
      }
    },

    hasPending(): boolean {
      return hasQueued || inFlight !== null;
    },
  };
}
