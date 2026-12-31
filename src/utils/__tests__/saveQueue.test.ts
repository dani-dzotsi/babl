import { describe, expect, it, vi } from 'vitest';
import { createSaveQueue } from '../saveQueue';

describe('createSaveQueue', () => {
  it('coalesces rapid enqueues and persists the latest item after in-flight save finishes', async () => {
    const saved: string[] = [];
    let resolveFirst: (() => void) | undefined;

    const queue = createSaveQueue<string>(async (item) => {
      saved.push(item);
      if (item === 'v1') {
        await new Promise<void>((resolve) => {
          resolveFirst = resolve;
        });
      }
    });

    queue.enqueue('v1');
    queue.enqueue('v2');
    queue.enqueue('v3');

    expect(queue.hasPending()).toBe(true);
    resolveFirst?.();
    await queue.flush();

    expect(saved).toEqual(['v1', 'v3']);
    expect(queue.hasPending()).toBe(false);
  });

  it('propagates errors from flush while allowing subsequent saves', async () => {
    const saveFn = vi
      .fn<(item: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValueOnce(undefined);

    const queue = createSaveQueue(saveFn);
    queue.enqueue('fail-me');
    await expect(queue.flush()).rejects.toThrow('disk full');

    queue.enqueue('succeed-me');
    await expect(queue.flush()).resolves.toBeUndefined();
    expect(saveFn).toHaveBeenCalledTimes(2);
  });
});
