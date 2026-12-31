import { beforeEach, describe, expect, it } from 'vitest';
import { createIndexedDbStore } from '../indexedDbStore';
import { StorageError } from '../../utils/errors';

describe('createIndexedDbStore', () => {
  let dbName: string;

  beforeEach(() => {
    dbName = `babel-test-${crypto.randomUUID()}`;
  });

  it('supports create, get, save, list ordering, duplicate, and delete', async () => {
    const store = createIndexedDbStore(dbName);

    const first = await store.create('First Doc', {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Alpha beta' }] }],
    });
    expect(first.title).toBe('First Doc');
    expect(first.wordCount).toBe(2);

    const second = await store.create('Second Doc');
    const updatedFirst = await store.save({
      ...first,
      title: 'First Doc Updated',
      updatedAt: second.updatedAt + 1000,
    });

    const list = await store.list();
    expect(list.map((d) => d.id)).toEqual([updatedFirst.id, second.id]);

    const fetched = await store.get(updatedFirst.id);
    expect(fetched?.title).toBe('First Doc Updated');

    const copy = await store.duplicate(updatedFirst.id);
    expect(copy.id).not.toBe(updatedFirst.id);
    expect(copy.title).toBe('First Doc Updated (Copy)');

    await store.delete(second.id);
    expect(await store.get(second.id)).toBeNull();
  });

  it('raises StorageError with CORRUPT_RECORD for malformed stored data', async () => {
    const store = createIndexedDbStore(dbName);
    const doc = await store.create('Healthy');

    // Corrupt record directly in IndexedDB
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open(dbName, 1);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('documents', 'readwrite');
        tx.objectStore('documents').put({ id: doc.id, broken: true });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    await expect(store.get(doc.id)).rejects.toMatchObject({
      name: 'StorageError',
      code: 'CORRUPT_RECORD',
    } satisfies Partial<StorageError>);
  });
});
