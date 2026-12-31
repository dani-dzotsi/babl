import type { JSONContent } from '@tiptap/core';
import {
  CURRENT_SCHEMA_VERSION,
  parseDocumentRecord,
  toDocumentSummary,
  type DocumentRecord,
  type DocumentSummary,
} from '../types/document';
import { computeExcerpt, computeWordCount, extractPlainText } from '../utils/documentStats';
import { StorageError } from '../utils/errors';
import { logger } from '../utils/logger';
import type { DocumentStore } from './documentStore';

const DEFAULT_DB_NAME = 'babel-docs';
const STORE_NAME = 'documents';
const DB_VERSION = 1;

function createBlankContent(): JSONContent {
  return { type: 'doc', content: [{ type: 'paragraph' }] };
}

function mapDomError(error: unknown, fallbackMessage: string): StorageError {
  if (error instanceof StorageError) return error;
  const errName = error instanceof DOMException ? error.name : undefined;
  if (errName === 'QuotaExceededError') {
    return new StorageError(
      'Browser storage quota exceeded. Export a JSON backup to avoid losing work.',
      'QUOTA_EXCEEDED',
      error,
    );
  }
  return new StorageError(fallbackMessage, 'UNKNOWN', error);
}

function openDatabase(dbName: string): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(
      new StorageError('IndexedDB is not available in this browser.', 'UNAVAILABLE'),
    );
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(mapDomError(request.error, 'Failed to open document database.'));
    request.onblocked = () =>
      reject(new StorageError('Database upgrade is blocked by another open tab.', 'UNAVAILABLE'));
  });
}

function buildRecord(
  id: string,
  title: string,
  content: JSONContent,
  createdAt: number,
  updatedAt: number,
): DocumentRecord {
  const plainText = extractPlainText(content);
  return parseDocumentRecord({
    id,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title: title.trim() || 'Untitled Document',
    content,
    excerpt: computeExcerpt(plainText),
    wordCount: computeWordCount(plainText),
    createdAt,
    updatedAt,
  });
}

export function createIndexedDbStore(dbName = DEFAULT_DB_NAME): DocumentStore {
  let dbPromise: Promise<IDBDatabase> | null = null;

  const getDb = (): Promise<IDBDatabase> => {
    if (!dbPromise) {
      dbPromise = openDatabase(dbName).catch((err) => {
        dbPromise = null;
        throw err;
      });
    }
    return dbPromise;
  };

  const runRead = async <T>(
    operation: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> => {
    const db = await getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = operation(tx.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(mapDomError(request.error, 'Failed to read documents.'));
    });
  };

  const runWrite = async (
    operation: (store: IDBObjectStore) => IDBRequest<unknown>,
  ): Promise<void> => {
    const db = await getDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const request = operation(tx.objectStore(STORE_NAME));
      request.onerror = () => reject(mapDomError(request.error, 'Failed to save document.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(mapDomError(tx.error, 'Failed to commit document transaction.'));
      tx.onabort = () => reject(mapDomError(tx.error, 'Document transaction was aborted.'));
    });
  };

  const parseStored = (raw: unknown, idHint?: string): DocumentRecord => {
    try {
      return parseDocumentRecord(raw);
    } catch (error) {
      logger.error('Corrupt document record encountered in IndexedDB', { idHint, error });
      throw new StorageError(
        'A stored document appears to be corrupted and could not be loaded.',
        'CORRUPT_RECORD',
        error,
      );
    }
  };

  return {
    async list(): Promise<DocumentSummary[]> {
      const rawItems = await runRead<unknown[]>((store) => store.getAll());
      const summaries: DocumentSummary[] = [];

      for (const raw of rawItems) {
        try {
          summaries.push(toDocumentSummary(parseStored(raw)));
        } catch (error) {
          logger.warn('Skipping unreadable document record in library list', { error });
        }
      }

      return summaries.sort((a, b) => b.updatedAt - a.updatedAt);
    },

    async get(id: string): Promise<DocumentRecord | null> {
      const raw = await runRead<unknown>((store) => store.get(id));
      if (raw === undefined) return null;
      return parseStored(raw, id);
    },

    async create(title = 'Untitled Document', content?: JSONContent): Promise<DocumentRecord> {
      const now = Date.now();
      const record = buildRecord(
        crypto.randomUUID(),
        title,
        content ?? createBlankContent(),
        now,
        now,
      );
      await runWrite((store) => store.add(record));
      return record;
    },

    async save(doc: DocumentRecord): Promise<DocumentRecord> {
      const normalized = buildRecord(
        doc.id,
        doc.title,
        doc.content,
        doc.createdAt,
        doc.updatedAt,
      );
      await runWrite((store) => store.put(normalized));
      return normalized;
    },

    async duplicate(id: string): Promise<DocumentRecord> {
      const existing = await this.get(id);
      if (!existing) {
        throw new StorageError('Document not found.', 'NOT_FOUND');
      }
      const now = Date.now();
      const copy = buildRecord(
        crypto.randomUUID(),
        `${existing.title} (Copy)`,
        structuredClone(existing.content),
        now,
        now,
      );
      await runWrite((store) => store.add(copy));
      return copy;
    },

    async delete(id: string): Promise<void> {
      await runWrite((store) => store.delete(id));
    },
  };
}
